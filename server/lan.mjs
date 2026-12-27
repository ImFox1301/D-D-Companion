import { createServer } from "node:https";
import { request } from "node:http";
import { networkInterfaces } from "node:os";
import { randomBytes } from "node:crypto";
import { readFile, unlink, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QRCodeSVG } from "qrcode.react";

const [ip, certPath] = process.argv.slice(2);
const nic = Object.values(networkInterfaces())
  .flat()
  .find((n) => n?.address === ip && !n.internal);
if (!nic || !/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))
  throw Error("Нужен локальный IPv4");
const network = (address) =>
  address
    .split(".")
    .map((v, i) => Number(v) & Number(nic.netmask.split(".")[i]))
    .join(".");
const host = ip + ":3443";
const origin = "https://" + host;
const key = randomBytes(24).toString("base64url");
const duration = 4 * 3600;
const pfx = await readFile(certPath);
await unlink(certPath);
const server = createServer({
  pfx,
  passphrase: process.env.LAN_PASSWORD,
  minVersion: "TLSv1.2",
});
delete process.env.LAN_PASSWORD;
server.on("connection", (socket) => {
  if (!socket.remoteAddress || network(socket.remoteAddress) !== network(ip))
    socket.destroy();
});
const paired = (req) =>
  (req.headers.cookie ?? "").split(/;\s*/).includes("__Host-md_lan=" + key);
const valid = (req) =>
  req.headers.host === host &&
  (!req.headers.origin || req.headers.origin === origin) &&
  req.url.startsWith("/") &&
  !req.url.startsWith("//");
function proxy(req) {
  const headers = { ...req.headers };
  headers.cookie = (headers.cookie ?? "")
    .split(/;\s*/)
    .filter((c) => c.startsWith("md_session="))
    .join("; ");
  return request({
    host: "127.0.0.1",
    port: 3100,
    method: req.method,
    path: req.url,
    headers,
    agent: false,
  });
}
server.on("request", (req, res) => {
  if (!valid(req)) return res.writeHead(403).end();
  if (req.url === "/join/" + key) {
    res.writeHead(303, {
      Location: "/#rooms",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Set-Cookie":
        "__Host-md_lan=" +
        key +
        "; Path=/; Max-Age=" +
        duration +
        "; Secure; HttpOnly; SameSite=Lax",
    });
    return res.end();
  }
  if (!paired(req)) {
    res.writeHead(403, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });
    return res.end("Для подключения откройте ссылку из QR-кода на компьютере.");
  }
  const upstream = proxy(req);
  upstream.on("error", () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  upstream.on("response", (response) => {
    const headers = response.headers;
    if (headers["set-cookie"])
      headers["set-cookie"] = headers["set-cookie"].map((c) => c + "; Secure");
    res.writeHead(response.statusCode, headers);
    response.pipe(res);
  });
  req.pipe(upstream);
});
server.on("upgrade", (req, socket, head) => {
  if (
    !valid(req) ||
    !paired(req) ||
    !req.url.startsWith("/socket.io/") ||
    req.headers.upgrade?.toLowerCase() !== "websocket"
  )
    return socket.destroy();
  const upstream = proxy(req);
  upstream.on("error", () => socket.destroy());
  upstream.on("response", (res) => {
    res.resume();
    socket.destroy();
  });
  upstream.on("upgrade", (res, peer, rest) => {
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\n" +
        Object.entries(res.headers)
          .map(([k, v]) => k + ": " + v)
          .join("\r\n") +
        "\r\n\r\n",
    );
    if (rest.length) socket.write(rest);
    if (head.length) peer.write(head);
    socket.on("close", () => peer.destroy());
    peer.on("error", () => socket.destroy());
    peer.on("close", () => socket.destroy());
    socket.pipe(peer).pipe(socket);
  });
  socket.on("error", () => upstream.destroy());
  upstream.end();
});
server.listen(3443, ip, async () => {
  const link = origin + "/join/" + key;
  const svg = renderToStaticMarkup(
    createElement(QRCodeSVG, {
      value: link,
      size: 300,
      marginSize: 4,
      level: "M",
    }),
  );
  await writeFile(".test-data/lan.svg", svg);
  await writeFile(".test-data/lan-url.txt", link);
  setTimeout(() => process.exit(0), duration * 1000).unref();
});
