import { readdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
const files = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile())
  .map((f) => f.parentPath.replaceAll("\\", "/").slice(4) + "/" + f.name);
await writeFile(
  "dist/sw.js",
  `
const name="mydungeon-${randomUUID()}"
const paths=${JSON.stringify(files)}
self.addEventListener("install",event=>event.waitUntil(caches.open(name).then(c=>c.addAll(paths.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting())))
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("mydungeon-")&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url)
 const path=url.pathname==="/"?"/index.html":url.pathname
 if(event.request.method==="GET"&&url.origin===self.location.origin&&paths.includes(path))
 event.respondWith(caches.open(name).then(async c=>await c.match(path)||fetch(event.request)))
})
`,
);
