import { type Look, skin, locks, cloaks, eyes } from "./portraitStyle";

const midnight = "161128",
  ink = "140e21",
  bronze = "81442e",
  gold = "e49b3f",
  shine = "ffe68d",
  white = "fff8dd";
const skies = [
  ["181239", "312261", "624496", "a882d7", "f8cefb", "372465", "211941"],
  ["58264a", "a74154", "e77256", "ffb468", "fffbc0", "9f4d57", "522645"],
  ["092330", "114343", "227565", "68af71", "fcf5b0", "154849", "0e2433"],
  ["12183c", "253b76", "307dad", "51d1cf", "d4fffc", "234773", "152447"],
  ["231329", "591636", "a42737", "ee5329", "ff9e38", "732039", "321730"],
  ["301743", "732858", "b9507c", "ed859c", "ffebc4", "69345c", "321e43"],
];
// Integer scanlines keep the portrait and the equipment preview on the same pixel grid.
export function pixelTools(ctx: CanvasRenderingContext2D) {
  function r(c: string, x: number, y: number, w = 1, h = 1) {
    ctx.fillStyle = "#" + c;
    ctx.fillRect(x, y, w, h);
  }
  function line(c: string, ...p: number[]) {
    for (let i = 2; i < p.length; i += 2) {
      const x = p[i - 2],
        y = p[i - 1],
        dx = p[i] - x,
        dy = p[i + 1] - y,
        len = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (let n = 0; n <= len; n++)
        r(c, Math.round(x + (n * dx) / len), Math.round(y + (n * dy) / len));
    }
  }
  function poly(c: string, ...p: number[]) {
    const ys = p.filter((_, i) => i % 2);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const xs: number[] = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        if (p[i + 1] > y !== p[j + 1] > y)
          xs.push(
            Math.round(
              p[i] + ((y - p[i + 1]) * (p[j] - p[i])) / (p[j + 1] - p[i + 1]),
            ),
          );
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2)
        r(c, xs[i], y, xs[i + 1] - xs[i] + 1);
    }
    line(c, ...p, p[0], p[1]);
  }
  function shape(c: string, ...p: number[]) {
    poly(c, ...p);
    line(ink, ...p, p[0], p[1]);
  }
  function disc(c: string, x: number, y: number, a: number, b = a) {
    for (let i = -b; i <= b; i++) {
      const k = Math.round(a * Math.sqrt(1 - (i * i) / (b * b)));
      r(c, x - k, y + i, k * 2 + 1);
    }
  }
  function star(c: string, x: number, y: number) {
    r(c, x - 1, y, 3);
    r(c, x, y - 2, 1, 5);
  }
  return { r, line, poly, shape, disc, star };
}
// The same low, gold-edged collar is used for the portrait and the fitted armour.
export function drawNeckline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  [, shade, mid, tone, light]: string[],
  [, dark, fold, cloth, edge]: string[],
  gem: string,
) {
  const { r, line, poly, shape } = pixelTools(ctx);
  ctx.save();
  ctx.translate(x, y);
  shape(
    dark,
    -15,
    -5,
    -6,
    -2,
    0,
    4,
    10,
    -3,
    19,
    -6,
    16,
    2,
    9,
    7,
    0,
    13,
    -8,
    7,
    -13,
    2,
  );
  poly(fold, -14, -4, -7, -1, 0, 8, 11, -1, 17, -4, 14, 2, 0, 11, -10, 4);
  line(cloth, -13, -2, -10, 2, -5, 6);
  line(edge, 9, 5, 14, 1, 16, -2);
  poly(
    mid,
    -6,
    -9,
    10,
    -9,
    10,
    -5,
    14,
    -1,
    9,
    2,
    4,
    5,
    0,
    10,
    -4,
    5,
    -10,
    0,
    -6,
    -4,
  );
  poly(shade, -6, -8, 9, -7, 7, -3, 0, 0, -5, -2);
  poly(tone, -8, 0, -4, -1, 0, 1, 8, -2, 12, -1, 5, 3, 1, 7, -2, 6);
  line(light, -7, 0, -4, 0, -2, 1);
  line(light, 3, 1, 7, -1, 10, -1);
  line(mid, 0, 4, 1, 6, 0, 9);
  line(shade, 0, 6, 0, 9);
  line(ink, -11, 0, -5, 4, 0, 10, 5, 4, 14, -1);
  line(gold, -11, 1, -6, 5, 0, 11, 6, 5, 15, -1);
  line(shine, -10, 2, -7, 4);
  line(shine, 6, 5, 10, 2);
  shape(gold, -3, 11, 0, 8, 3, 11, 0, 15);
  r(gem, -1, 10, 3, 3);
  r(white, -1, 10);
  ctx.restore();
}
export function paint(
  ctx: CanvasRenderingContext2D,
  s: Look,
  layer: "portrait" | "head" | "landscape" = "portrait",
  blink = false,
) {
  const { r, line, poly, shape, disc, star } = pixelTools(ctx);
  const [, sd, sm, sb, sl] = skin[s.skin],
    [, hd, hm, hb, hl] = locks[s.locks],
    [, cd, cm, cb, cl] = cloaks[s.cloak];
  const [, eye, glow] = eyes[s.eyes],
    sky = skies[s.sky];
  const dwarf = s.race === 2,
    elf = s.race === 1,
    small = s.race === 3;
  function jewel(x: number, y: number, a = 4) {
    shape(gold, x - a, y, x, y - a - 1, x + a, y, x, y + a + 1);
    line(shine, x - a + 1, y, x, y - a);
    poly(eye, x - a + 2, y, x, y - a + 1, x + a - 2, y, x, y + a - 1);
    r(glow, x - 1, y - 1, 2, 2);
    r(white, x - 1, y - 1);
  }
  ctx.save();
  if (layer !== "head") {
    // Backlit horizon, distant ridges and silhouettes.
    r(sky[0], 0, 0, 64, 64);
    for (let i = 1; i < 4; i++) {
      r(sky[i], 0, i * 9 - 1, 64, 56 - i * 9);
      for (let x = 0; x < 64; x += 2) r(sky[i], x, i * 9 - (x % 4 ? 2 : 1));
    }
    disc(sky[3], 12, 14, 10);
    disc(sky[4], 12, 14, 8);
    if (s.sky === 4) disc(sky[0], 13, 13, 7);
    for (let i = 0; i < 44; i++)
      r(
        i % 3 ? sky[4] : white,
        (i * 17 + 2) % 64,
        (i * i * 3 + i * 8 + 4) % 30,
      );
    star(white, 53, 8);
    star(sky[4], 4, 25);
    for (const [x, y] of [
      [0, 18],
      [42, 23],
      [6, 22],
      [52, 17],
      [2, 31],
      [46, 27],
    ]) {
      r(sky[3], x, y, 14);
      r(sky[3], x + 4, y - 1, 6);
      r(sky[4], x + 2, y + 2, 9);
    }
    for (let x = -4; x < 76; x += 14) {
      const y = 25 + ((x + 9) % 9);
      poly(sky[5], x - 15, 44, x, y, x + 14, 43);
      poly(sky[2], x - 8, y + 10, x, y, x - 1, y + 5, x - 3, y + 5);
    }
    r(sky[6], 0, 43, 64, 21);
    for (let i = 0; i < 22; i++) {
      const x = (i * 17) % 64,
        y = 29 + ((i * 9) % 14);
      for (let a = 1; a < 6; a++)
        poly(
          i % 2 ? sky[6] : midnight,
          x - a,
          y + a * 3,
          x,
          y - 2 + a * 2,
          x + a,
          y + a * 3,
        );
    }
    if (s.sky !== 2) {
      for (const [x, y, w] of [
        [57, 20, 3],
        [51, 28, 2],
        [60, 31, 3],
        [4, 32, 2],
      ]) {
        r(sky[6], x - w, y, 2 * w + 1, 19);
        poly(sky[6], x - w - 1, y, x, y - 9, x + w + 1, y);
        r(sky[4], x - 1, y + 2, 1, 2);
        r(sky[3], x + 1, y + 6, 1, 2);
      }
    }
    if (layer === "landscape") {
      ctx.restore();
      return;
    }
    ctx.translate(0, small ? 4 : dwarf ? 2 : 0);
    // Implements and weapons rise behind the shoulder.
    if (s.weapon) {
      if (s.job === 2 && s.garb) {
        shape("69708c", 3, 24, 10, 30, 13, 44, 7, 45);
        line(white, 4, 26, 8, 31, 11, 43);
        shape(gold, 2, 44, 16, 41, 16, 44, 4, 47);
        line(bronze, 10, 46, 13, 57);
        jewel(10, 44, 3);
      } else if (s.job === 1 && s.style === 2) {
        for (const x of [6, 10, 14]) {
          line(ink, x, 16, x + 5, 45);
          line(gold, x + 1, 19, x + 6, 44);
          shape(cb, x - 2, 14, x + 2, 18, x + 3, 25, x - 1, 21);
          line(cl, x - 1, 16, x + 2, 22);
        }
        shape(bronze, 5, 30, 17, 28, 21, 49, 10, 52);
        line(gold, 6, 32, 17, 30);
      } else if (s.job === 0 || s.job === 1) {
        const x = s.job === 1 ? 10 : 59,
          sign = x > 32 ? 1 : -1;
        const blade = (c: string, w: number, y: number) =>
          poly(
            c,
            x - w - 6 * sign,
            48,
            x - w,
            24,
            x + sign * 3,
            y,
            x + w,
            24,
            x + w - 6 * sign,
            48,
          );
        const slim = s.job === 0 ? s.garb : 1 - s.garb;
        blade(ink, 4 - slim, 12);
        blade("78829c", 3 - slim, 15);
        line(white, x - 2 - 5 * sign, 45, x - 2, 24, x + 3 * sign, 15);
        line("cbddef", x - 5 * sign, 44, x, 24, x + 3 * sign, 15);
        line("445077", x + 2 - 5 * sign, 44, x + 2, 24);
        if (s.job === 0) {
          // Keep the sword distinct from silver hair, even at avatar size.
          star(white, x - 1, 21);
          shape(bronze, 51, 41, 58, 42, 55, 55, 48, 52);
          line(shine, 53, 42, 50, 51);
          shape(gold, 46, 37, 54, 39, 62, 39, 62, 43, 53, 43, 46, 40);
          line(shine, 47, 38, 55, 40, 61, 40);
          jewel(54, 41, 3);
        } else {
          r(bronze, 1, 39, 13, 4);
          r(gold, 1, 39, 13);
          jewel(7, 40, 3);
        }
      } else {
        const x = 8;
        r(ink, x - 3, 24, 7, 37);
        r(bronze, x - 2, 25, 5, 34);
        r(gold, x - 1, 25, 1, 34);
        for (let i = 0; i < 5; i++)
          line(ink, x - 2, 35 + i * 4, x + 2, 33 + i * 4);
        if (s.style === 2) {
          disc(ink, 8, 21, 7);
          disc(gold, 8, 21, 6);
          disc(cd, 8, 21, 5);
          disc(shine, 8, 21, 4);
          disc(cd, 10, 19, 4);
          star(white, 12, 17);
          r(white, 6, 20);
          jewel(8, 29, 3);
        } else if (s.job === 2 && s.style === 1) {
          disc(ink, 8, 20, 7);
          disc(eye, 8, 20, 6);
          disc(glow, 7, 19, 4);
          r(white, 5, 16, 2, 2);
          line(shine, 2, 22, 6, 26, 10, 26, 14, 21);
          star(white, 13, 12);
          star(glow, 3, 14);
        } else if (s.job === 2) {
          shape(bronze, 1, 20, 6, 26, 10, 26, 15, 20, 13, 28, 8, 33, 3, 28);
          line(shine, 2, 23, 4, 27, 8, 30);
          line(gold, 9, 30, 12, 27, 14, 23);
          shape(eye, 4, 20, 8, 12, 12, 19, 8, 26);
          poly(glow, 5, 20, 8, 14, 9, 19, 8, 24);
          line(white, 5, 20, 8, 15);
          star(white, 6, 17);
          r(glow, 13, 16);
          r(glow, 2, 20);
        } else {
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            line(
              shine,
              8,
              22,
              8 + Math.round(8 * Math.cos(a)),
              22 + Math.round(8 * Math.sin(a)),
            );
          }
          disc(ink, 8, 22, 6);
          disc(gold, 8, 22, 5);
          disc(cd, 8, 22, 4);
          jewel(8, 22);
        }
      }
    }
  }
  const covered = s.head >= 2;
  const hair = s.hair;
  const elven = hair === 7 || hair === 10;
  // Only cuts that actually reach the nape get a rear layer.
  if (hair === 1) {
    shape(
      hd,
      15,
      21,
      43,
      16,
      48,
      22,
      49,
      36,
      51,
      42,
      43,
      44,
      37,
      40,
      23,
      41,
      13,
      43,
      15,
      35,
    );
    poly(hm, 44, 26, 47, 25, 48, 36, 50, 41, 44, 39);
    line(hb, 46, 32, 46, 37, 48, 40);
  } else if (hair === 10 || hair === 11) {
    shape(
      hd,
      14,
      23,
      36,
      15,
      48,
      21,
      51,
      38,
      55,
      49,
      48,
      54,
      41,
      48,
      23,
      44,
      11,
      49,
      14,
      37,
    );
    if (hair === 10) {
      poly(hm, 45, 25, 49, 29, 49, 39, 54, 48, 50, 51, 46, 44);
      line(hb, 47, 31, 48, 40, 51, 46);
      line(hl, 49, 43, 51, 46);
    }
  } else if (!covered && hair === 9) {
    disc(ink, 42, 10, 11, 9);
    disc(hm, 42, 10, 10, 8);
    poly(hb, 33, 8, 36, 4, 43, 2, 49, 5, 45, 5, 39, 8);
    line(hl, 35, 7, 40, 4, 44, 4);
    line(hd, 49, 6, 47, 10, 42, 12);
    line(gold, 36, 10, 46, 16, 51, 17);
    line(shine, 38, 10, 44, 13, 51, 11);
  } else if (!covered && hair === 8) {
    disc(ink, 32, 23, 25, 19);
    disc(hd, 32, 23, 24, 18);
    for (const [x, y] of [
      [12, 29],
      [12, 21],
      [14, 15],
      [20, 10],
      [28, 8],
      [36, 8],
      [44, 10],
      [50, 15],
      [53, 22],
      [52, 30],
      [48, 35],
      [16, 34],
    ]) {
      disc(ink, x, y, 6);
      disc(hm, x, y, 5);
      disc(hd, x + 1, y + 1, 4);
    }
  } else if (!covered && hair === 4) {
    shape(
      hm,
      39,
      12,
      47,
      5,
      54,
      8,
      57,
      15,
      54,
      24,
      57,
      33,
      53,
      39,
      52,
      29,
      48,
      23,
      49,
      12,
    );
    line(hb, 44, 10, 49, 7, 53, 9, 55, 14, 53, 22);
    line(hl, 48, 8, 52, 9);
    r(gold, 43, 8, 3, 7);
  }
  if (s.head === 2) {
    shape(
      cd,
      9,
      43,
      12,
      19,
      21,
      8,
      36,
      3,
      49,
      13,
      54,
      29,
      51,
      37,
      55,
      45,
      43,
      51,
      21,
      50,
    );
    poly(cm, 10, 41, 13, 20, 21, 10, 35, 5, 22, 19, 16, 36);
    line(cl, 12, 26, 14, 19, 21, 11, 30, 7);
  }
  if (layer === "portrait") {
    shape(sm, 24, 37, 39, 36, 39, 46, 49, 51, 29, 59, 17, 48, 24, 44);
    poly(sd, 25, 41, 38, 37, 38, 44, 29, 51, 25, 46);
    // Character clothing: broad armour, wrapped leather, high collar, stole.
    const edge =
      (small ? 7 : dwarf ? 0 : 3) + (s.sex ? 2 : 0) + (1 - s.build) * 3;
    shape(
      cd,
      edge,
      65,
      edge + 3,
      52,
      17,
      46,
      23,
      43,
      30,
      51,
      40,
      43,
      48,
      47,
      61 - edge,
      52,
      65 - edge,
      65,
    );
    poly(
      cm,
      edge + 2,
      63,
      edge + 5,
      53,
      21,
      46,
      28,
      56,
      35,
      61,
      46,
      47,
      59 - edge,
      54,
      62 - edge,
      64,
    );
    if (s.job === 0 || (s.job === 3 && (s.style === 1 || s.garb))) {
      for (const [x, k] of [
        [18, -1],
        [45, 1],
      ]) {
        const far = x + k * ((small ? 8 : 13) + 2 * (s.build - 1) - s.sex) + 2;
        ctx.save();
        ctx.translate(0, k < 0 ? -2 : 1);
        shape(
          s.garb ? "632f36" : "485068",
          x - 4 * k,
          64,
          x - 1 * k,
          48,
          x + 6 * k,
          45,
          far,
          50,
          far + 4 * k,
          57,
          far,
          60,
          x + 6 * k,
          58,
          x + 2 * k,
          64,
        );
        poly(
          s.garb ? "b9633b" : "8996b6",
          x,
          50,
          x + 6 * k,
          46,
          far,
          51,
          far + 2 * k,
          55,
          x + 6 * k,
          52,
          x - k,
          56,
        );
        line(s.garb ? "ffbb77" : "e2e8ff", x, 51, x + 6 * k, 47, far, 51);
        line(gold, x - 2 * k, 58, x + 5 * k, 54, far + 1 * k, 57);
        r(shine, x + 5 * k, 54, 2);
        if (s.style === 1) jewel(x + 6 * k, 51, 3);
        ctx.restore();
      }
      shape(
        s.garb ? "693039" : "38405a",
        20,
        53,
        29,
        57,
        43,
        51,
        41,
        63,
        33,
        65,
        21,
        63,
      );
      line("b4c6de", 22, 59, 31, 62, 40, 58);
    } else if (s.job === 1) {
      for (let i = 0; i < 3; i++) {
        line(cd, 11, 52 + i * 4, 20, 54 + i * 4, 27, 61 + i * 4);
        line(cb, 12, 53 + i * 4, 20, 55 + i * 4);
      }
      shape("71383a", 27, 64, 49, 47, 55, 50, 38, 64);
      line("bc7050", 32, 62, 49, 49);
      r(gold, 43, 53, 6, 6);
      r(cd, 44, 54, 4, 4);
      r(shine, 45, 53, 3);
    } else {
      const trim = s.job === 3 ? "f2dab4" : cb;
      for (const [x, k] of [
        [19, -1],
        [44, 1],
      ]) {
        poly(trim, x, 47, x + 8 * k, 49, x + 4 * k, 64, x - 6 * k, 64);
        line(gold, x + 8 * k, 50, x + 4 * k, 64);
        line(shine, x + 7 * k, 51, x + 3 * k, 64);
        line(cd, x, 50, x - 6 * k, 63);
        if (s.job === 2) star(shine, x + 2 * k, 57);
        else {
          r(gold, x - 1, 54, 3, 9);
          r(gold, x - 3, 56, 7, 2);
        }
      }
      if (s.job === 3) {
        r("ded4c8", 25, 55, 12, 9);
        r("a98b8e", 33, 56, 4, 8);
      }
    }
    if (s.sex && s.fantasy) {
      drawNeckline(ctx, 28, 48, skin[s.skin], cloaks[s.cloak], eye);
    } else {
      const high = s.job === 2 || s.style === 2;
      ctx.save();
      ctx.translate(-3, 0);
      shape(
        cm,
        14,
        high ? 38 : 44,
        23,
        44,
        29,
        51,
        34,
        49,
        48,
        high ? 37 : 43,
        46,
        49,
        39,
        54,
        29,
        57,
        18,
        52,
      );
      line(cb, 16, high ? 41 : 46, 22, 47, 27, 52);
      line(cl, 19, 49, 25, 52);
      line(cb, 34, 53, 43, 47, 46, high ? 42 : 45);
      line(s.style === 1 ? cl : gold, 18, 51, 28, 55, 35, 54, 44, 49);
      if (s.style === 2) {
        for (let i = 0; i < 5; i++)
          line(
            shine,
            44 + i * 2,
            50 + (i % 2),
            46 + i * 2,
            54 + (i % 2),
            47 + i * 2,
            51,
          );
      }
      jewel(30, 55, s.job === 1 ? 3 : 5);
      if (s.job === 3) r(gold, 29, 60, 3, 4);
      ctx.restore();
    }
  }
  // Face and ears, asymmetric light from the left.
  const jaw = s.sex ? 1 : 0;
  const l = (dwarf ? 14 : 16) + jaw,
    right = (dwarf ? 47 : 44) - jaw,
    chin = small ? 43 : elf ? 46 : 45;
  if (small) {
    disc(ink, 17, 32, 5, 6);
    disc(sb, 17, 32, 4, 5);
  }
  shape(
    sm,
    l,
    22,
    24,
    13,
    38,
    13,
    right,
    22,
    right,
    34,
    right - 3 - jaw,
    40,
    31,
    chin,
    24,
    chin,
    l + 1 + jaw,
    38,
  );
  poly(
    sb,
    l + 1,
    23,
    27,
    16,
    36,
    17,
    40,
    25,
    38,
    36,
    31,
    42,
    25,
    chin - 1,
    l + 2,
    37,
  );
  poly(sl, l + 2, 25, 25, 20, 30, 21, 26, 30, l + 2, 33);
  poly(sl, 22, 34, 26, 34, 24, 37, 21, 36);
  poly(sl, 30, 33, 37, 33, 34, 36, 29, 35);
  poly(sd, 38, 22, right - 1, 25, right - 2, 36, 33, 41, 37, 35);
  if (elf) {
    shape(sm, 16, 31, 11, 25, 12, 31, 17, 35);
    line(sl, 12, 27, 16, 31);
    shape(sb, 40, 29, 47, 27, 57, 21, 53, 31, 46, 37, 40, 36);
    line(sl, 42, 30, 47, 28, 55, 23);
    poly(sd, 43, 32, 50, 28, 53, 26, 49, 31, 46, 32, 44, 35);
    r(gold, 46, 34, 2, 3);
    r(shine, 47, 34, 1, 2);
  } else {
    disc(ink, right - 1, 32, small ? 6 : 4, small ? 6 : 5);
    disc(sb, right - 1, 32, small ? 5 : 3, small ? 5 : 4);
    line(sd, right - 2, 32, right, 30, right + 1, 32, right - 1, 34);
  }
  if (s.style === 2 || elf) {
    r(shine, right - 1, 36, 2, 4);
    jewel(right, 40, 3);
  }
  // Eyes, brows and nose.
  const ey = small ? 28 : 29;
  for (const [x, w, k] of [
    [19, 5, -1],
    [29, 8, 1],
  ]) {
    r(sm, x - 1, ey - 2, w + 2, 4);
    if (blink) {
      line(ink, x - 1, ey + 1, x + 1, ey + 3, x + w - 2, ey + 3, x + w, ey + 1);
    } else {
      r(ink, x - 1, ey - 1, w + 1, 2);
      r(ink, x + (k === 1 ? w : -1), ey - 2, 2);
      r(white, x, ey + 1, w, small ? 4 : 3);
      r(ink, x + 1, ey, 4, small ? 6 : 5);
      r(eye, x + 1, ey + 1, 3, small ? 4 : 3);
      r(glow, x + 1, ey + (small ? 4 : 3), 2);
      r(ink, x + 1, ey, 2, small ? 4 : 3);
      r(white, x + 2, ey + 1);
      r(sm, x + 4, ey + 4, 2);
    }
    const tilt = [1, 0, 2][s.mood] * k;
    line(hd, x - 1, ey - 4 + tilt, x + w, ey - 4 - tilt);
    if (s.sex) {
      const corner = k === 1 ? x + w : x - 1;
      if (!blink) line(ink, corner, ey - 1, corner + k * 2, ey - 3);
      r(sm, x + (k === 1 ? 3 : 0), ey + 6, 3);
    } else if (dwarf || s.job === 0 || s.mood === 2)
      line(hd, x - 1, ey - 3 + tilt, x + w, ey - 3 - tilt);
  }
  line(sm, 26, 30, 23, 35, 27, 36);
  r(sd, 24, 36, dwarf ? 5 : 3);
  r(sl, 24, 34, dwarf ? 4 : 2, 2);
  ctx.save();
  ctx.translate(-2, 0);
  r(sd, 27, 39, 6);
  r(sm, 28, 40, 4);
  r(sl, 28, 41, 3);
  if (s.mood === 1) {
    r(sd, 25, 38, 10);
    r(sd, 27, 39, 6, 2);
    r(white, 27, 38, 6);
    r(sm, 21, 36, 3);
    r(sm, 35, 36, 3);
  } else if (s.mood === 2) {
    r(sd, 26, 40);
    r(sd, 33, 40);
  } else if (s.job === 1) r(sd, 33, 38);
  if (s.sex && s.mood !== 1) r("ad425a", 28, 40, 4);
  ctx.restore();
  if (s.mark === 1)
    for (const [x, y] of [
      [22, 34],
      [24, 35],
      [35, 35],
      [37, 34],
      [33, 34],
      [38, 36],
    ])
      r(sd, x, y);
  if (s.mark === 2) {
    line(sd, 38, 22, 36, 29);
    line(sd, 35, 33, 33, 38);
    line(sl, 36, 34, 34, 38);
  }
  if (s.mark === 3) {
    line(eye, 38, 33, 35, 36, 37, 37, 36, 39);
    r(glow, 36, 35, 2);
    r(eye, 23, 34, 1, 3);
    r(glow, 23, 34);
  }
  if (s.mark === 4) {
    line(ink, 19, 36, 43, 23);
    shape("30243c", 28, 28, 38, 27, 38, 32, 33, 35, 29, 33);
    r(gold, 30, 29, 2);
  }
  if (s.beard) {
    if (s.beard === 1) {
      for (let i = 0; i < 9; i++)
        r(sd, 22 + i * 2, 39 + Math.round(4 * Math.sin(i / 2.5)));
      r(sd, 26, 38, 8);
    } else {
      shape(
        hd,
        l,
        32,
        24,
        38,
        28,
        42,
        33,
        41,
        right - 4,
        33,
        right - 3,
        43,
        37,
        51,
        29,
        55,
        21,
        49,
        l + 2,
        41,
      );
      poly(hm, l + 2, 36, 24, 41, 31, 44, 39, 39, 36, 47, 29, 53, 24, 48);
      for (let j = 0; j < 3; j++)
        line(hb, 22 + j * 4, 43 + (j % 2), 24 + j * 4, 47, 26 + j * 3, 49 - j);
      shape(hb, 18, 41, 21, 37, 26, 36, 30, 36, 39, 40, 35, 41, 28, 38, 23, 40);
      line(hl, 21, 38, 25, 37);
      r(hl, 32, 37, 2);
      if (s.beard === 3)
        for (const x of [22, 35]) {
          r(hd, x - 2, 43, 5, 10);
          r(hb, x - 1, 44, 2, 8);
          r(gold, x - 2, 47, 5, 3);
          r(shine, x - 1, 47, 2);
        }
    }
  }
  // Tuck tall cuts under headgear, keeping the side braids and locks visible.
  if (hair === 6 && !covered) {
    shape(
      sm,
      l,
      24,
      l,
      20,
      23,
      13,
      37,
      11,
      right,
      19,
      right,
      25,
      39,
      23,
      29,
      18,
      19,
      23,
    );
    poly(sb, l + 1, 22, 23, 15, 30, 16, 35, 21, 24, 23);
    poly(sd, 35, 16, 42, 19, 43, 25, 38, 22);
    line(sl, 36, 19, 41, 22);
    line(sl, 39, 23, 41, 24);
    shape(
      hm,
      20,
      21,
      16,
      14,
      21,
      15,
      20,
      7,
      25,
      10,
      28,
      2,
      31,
      7,
      36,
      1,
      37,
      7,
      46,
      4,
      43,
      10,
      51,
      10,
      44,
      15,
      46,
      18,
      36,
      16,
      29,
      17,
    );
    poly(
      hb,
      20,
      18,
      23,
      15,
      22,
      10,
      26,
      13,
      28,
      5,
      31,
      10,
      35,
      4,
      34,
      11,
      43,
      6,
      40,
      12,
      47,
      11,
      39,
      14,
      31,
      13,
      24,
      18,
    );
    line(hl, 22, 17, 27, 13, 28, 8);
    line(hl, 30, 12, 34, 6);
    r(hl, 37, 10, 2);
  } else if (hair === 8 && !covered) {
    // Interlocking curls with highlights on the lit edge of the crown.
    disc(hm, 31, 16, 20, 11);
    for (let row = 0; row < 3; row++) {
      for (let j = 0; j < 7; j++) {
        const x = 12 + j * 6 + (row % 2) * 2,
          y = 6 + row * 6 + Math.round((j - 3) ** 2 * 0.83) + (j % 2);
        const a = 3 + ((row + j) % 2);
        disc(hd, x, y, a + 1);
        disc(row === 2 || j > 4 ? hm : hb, x - 1, y - 1, a);
        line(
          j > 4 || row === 2 ? hb : hl,
          x - 3,
          y - 1,
          x - 2,
          y - 3,
          x,
          y - 3,
        );
        r(hm, x - 1, y, 2, 2);
      }
    }
  } else if (elven || hair === 9 || hair === 11) {
    if (!covered) {
      shape(
        hm,
        14,
        27,
        14,
        19,
        20,
        12,
        30,
        8,
        40,
        10,
        47,
        15,
        49,
        23,
        43,
        26,
        36,
        21,
        29,
        17,
        22,
        22,
        18,
        22,
        16,
        29,
      );
      poly(hb, 15, 20, 21, 13, 29, 10, 37, 11, 30, 13, 23, 19, 18, 19);
      line(hl, 17, 18, 22, 14, 27, 12, 32, 12);
      line(hd, 30, 16, 36, 13, 43, 15, 48, 21);
      line(hb, 32, 17, 39, 16, 45, 19, 47, 23);
      line(hl, 35, 16, 40, 17, 43, 19);
      line(hd, 15, 22, 22, 20, 27, 16);
      if (hair === 9) {
        line(gold, 39, 10, 46, 13, 49, 18);
        r(shine, 45, 12, 2, 2);
        line(hb, 40, 21, 42, 25, 40, 32);
      }
      if (elven) {
        for (let i = 0; i < 5; i++) {
          const x = 31 + i * 3,
            y = 17 + i;
          shape(hb, x, y, x + 2, y - 2, x + 4, y + 1, x + 2, y + 2);
          r(hl, x + 1, y - 1, 2);
        }
        line(gold, 17, 21, 24, 17, 28, 13, 31, 16);
        r(shine, 26, 14, 2);
        r(gold, 44, 20, 3, 4);
        r(shine, 45, 20, 1, 2);
      }
    }
    if (hair === 10) {
      shape(hm, 16, 21, 18, 24, 16, 35, 18, 45, 15, 53, 11, 55, 14, 46, 12, 36);
      line(hb, 16, 24, 14, 33, 16, 45, 14, 51);
      shape(
        hm,
        39,
        23,
        42,
        25,
        41,
        34,
        45,
        42,
        47,
        50,
        45,
        57,
        51,
        62,
        43,
        60,
        41,
        55,
        43,
        46,
        39,
        38,
      );
      line(hb, 40, 27, 40, 36, 45, 46, 43, 55, 47, 60);
      line(hl, 41, 37, 44, 43);
      line(hl, 44, 56, 46, 58);
      line(gold, 42, 44, 46, 43);
    }
    if (hair === 7) {
      for (const [x, top, n] of [
        [15, 23, 9],
        [40, 24, 11],
      ]) {
        for (let i = 0; i < n; i++) {
          const xx = x + (i % 2) + (x > 20 ? Math.floor(i / 4) : 0),
            y = top + i * 3;
          shape(hm, xx - 2, y, xx, y - 2, xx + 2, y, xx, y + 4);
          line(hb, xx - 1, y, xx, y + 2, xx + 1, y + 1);
          r(hl, xx - 1, y);
          if (i === 4 || i === n - 1) {
            r(gold, xx - 2, y, 5, 2);
            r(shine, xx - 1, y, 2);
          }
        }
      }
    }
    if (hair === 11) {
      function lock(
        x: number,
        y: number,
        dx: number,
        len: number,
        band: boolean,
      ) {
        const mid = Math.round(len / 2);
        shape(
          hm,
          x - 2,
          y,
          x + 2,
          y - 1,
          x + dx + 2,
          y + mid,
          x + dx + 1,
          y + len,
          x + dx - 2,
          y + len - 1,
          x + dx - 2,
          y + mid,
        );
        line(hb, x - 1, y + 1, x + dx - 1, y + mid, x + dx - 1, y + len - 3);
        r(hl, x - 1, y + 2, 1, 3);
        if (band) {
          r(gold, x + dx - 2, y + len - 6, 4, 3);
          r(shine, x + dx - 1, y + len - 6, 1, 2);
        }
      }
      if (!covered) {
        for (let i = 0; i < 6; i++)
          lock(
            21 + i * 4,
            i < 2 ? 13 : 10,
            i < 3 ? -4 : 5,
            i === 2 || i === 3 ? 8 : 12,
            i === 4,
          );
      }
      lock(14, 24, -3, 26, false);
      lock(16, 22, 0, 23, true);
      lock(40, 23, 2, 29, true);
      lock(48, 36, 3, 19, false);
      lock(46, 37, 1, 23, true);
    }
  } else if (hair < 5) {
    const short = s.hair === 0;

    if (!covered) {
      shape(
        hm,
        14,
        28,
        14,
        19,
        18,
        13,
        27,
        9,
        39,
        10,
        46,
        15,
        49,
        22,
        46,
        26,
        42,
        27,
        40,
        34,
        37,
        24,
        31,
        19,
        25,
        22,
        19,
        23,
        18,
        32,
      );
      poly(hb, 15, 24, 17, 16, 27, 10, 36, 11, 28, 17, 20, 20);
      line(hl, 17, 19, 20, 15, 27, 12, 32, 12);
      line(hl, 20, 18, 24, 16);
      poly(hb, 32, 14, 40, 13, 45, 17, 47, 22, 40, 19, 42, 23);
      line(hl, 36, 14, 41, 15, 44, 18);
      if (s.hair === 3) {
        for (const [x, y] of [
          [16, 23],
          [16, 18],
          [21, 15],
          [25, 12],
          [32, 12],
          [38, 13],
          [44, 17],
          [45, 22],
          [40, 20],
          [34, 17],
          [28, 18],
          [22, 20],
        ]) {
          disc(hd, x, y, 5);
          disc(hb, x - 1, y - 1, 4);
          r(hl, x - 3, y - 3, 3);
          r(hm, x, y, 3, 2);
        }
      } else if (short) {
        for (let j = 0; j < 4; j++) {
          poly(
            hb,
            15 + j * 6,
            20 - j,
            21 + j * 6,
            7 + (j % 2) * 4,
            23 + j * 6,
            16,
          );
          line(hl, 17 + j * 6, 16, 21 + j * 6, 9 + (j % 2) * 4);
        }
        line(hd, 19, 23, 24, 22, 29, 18);
        r(hb, 16, 23, 2, 5);
      }
    }
    if (hair === 1 || hair === 2 || hair === 4) {
      if (!covered) {
        shape(
          hb,
          15,
          21,
          21,
          15,
          33,
          12,
          30,
          18,
          24,
          23,
          18,
          25,
          21,
          22,
          16,
          24,
        );
        line(hl, 17, 20, 24, 16, 30, 15);
        line(hm, 24, 20, 28, 18);
        r(hl, 22, 20, 2);
      }
      if (hair === 1) {
        shape(hm, 34, 15, 42, 18, 44, 30, 41, 40, 39, 42, 40, 34, 39, 24);
        line(hb, 36, 17, 40, 23, 41, 32, 40, 38);
        r(hl, 40, 24, 1, 4);

        poly(hb, 15, 22, 18, 22, 18, 39, 14, 43, 15, 36);
        r(hl, 16, 26, 1, 10);
      }
      if (hair === 2) {
        shape(hm, 39, 22, 43, 24, 44, 37, 41, 40, 40, 33);
        line(hb, 41, 25, 42, 35);
        for (let j = 0; j < 6; j++) {
          const x = 43 + (j % 2),
            y = 39 + j * 3;
          shape(hm, x - 4, y, x - 1, y - 3, x + 3, y, x, y + 4);
          line(hb, x - 2, y - 1, x, y + 1, x + 1, y);
          r(hl, x - 2, y - 1);
        }
        r(gold, 41, 56, 5, 3);
        r(shine, 42, 56, 2);
        poly(hb, 42, 59, 45, 59, 46, 63, 41, 62);
      }
    }
  }
  if (s.head === 1) {
    line(bronze, 16, 19, 26, 23, 43, 18);
    line(shine, 16, 18, 26, 22, 43, 17);
    for (const x of [21, 37]) {
      r(gold, x - 1, 17, 3, 4);
      r(shine, x, 16, 1, 3);
    }
    jewel(26, 20, 4);
  } else if (s.head === 2) {
    shape(
      cm,
      10,
      36,
      12,
      18,
      20,
      9,
      34,
      3,
      47,
      10,
      53,
      20,
      51,
      25,
      45,
      28,
      39,
      21,
      29,
      16,
      19,
      21,
      14,
      32,
    );
    poly(cb, 13, 24, 16, 16, 23, 9, 33, 5, 26, 12, 19, 16);
    line(cl, 16, 17, 21, 11, 31, 6);
    line(cl, 33, 6, 43, 10);
    line(gold, 14, 28, 19, 19, 29, 14, 40, 20, 45, 26);
    line(cd, 16, 25, 21, 18, 29, 14, 37, 17);
    if (s.job === 1 && s.style === 1)
      shape(cm, 19, 34, 29, 37, 39, 34, 36, 43, 29, 47, 21, 42);
  } else if (s.head === 3) {
    shape(
      "4a4b71",
      13,
      28,
      13,
      18,
      20,
      10,
      31,
      7,
      43,
      11,
      49,
      19,
      48,
      26,
      41,
      28,
      39,
      23,
      30,
      21,
      19,
      23,
      17,
      28,
    );
    poly("97a9c5", 14, 22, 16, 17, 22, 11, 30, 9, 25, 19);
    line("f4f4ff", 17, 17, 21, 13, 28, 10);
    r(white, 19, 17, 2, 2);
    poly(gold, 28, 8, 31, 5, 34, 10, 32, 24, 29, 26);
    r(shine, 30, 9, 1, 11);
    line(gold, 14, 23, 30, 20, 46, 23);
    jewel(28, 19, 4);
    for (const x of [15, 43]) {
      shape("626a92", x - 2, 24, x + 3, 23, x + 2, 32, x, 36);
      r(shine, x, 26);
    }
  } else if (s.head === 4) {
    shape(
      cm,
      13,
      16,
      22,
      7,
      36,
      1,
      50,
      4,
      54,
      11,
      45,
      8,
      39,
      9,
      48,
      18,
      57,
      20,
      60,
      24,
      39,
      22,
      27,
      20,
      13,
      23,
      4,
      21,
    );
    poly(cb, 15, 16, 23, 8, 36, 2, 45, 4, 32, 7, 24, 15);
    line(cl, 24, 9, 35, 4);
    poly(hd, 12, 17, 27, 13, 44, 14, 48, 18, 28, 17);
    line(gold, 8, 20, 27, 16, 46, 17, 55, 21);
    jewel(30, 15, 4);
    star(shine, 32, 8);
  }
  ctx.restore();
}
export function renderPortrait(look: Look, size = 320) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  paint(canvas.getContext("2d")!, look);
  if (size === 64) return canvas;
  const out = document.createElement("canvas");
  out.width = out.height = size;
  const ctx = out.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, 0, 0, size, size);
  return out;
}
