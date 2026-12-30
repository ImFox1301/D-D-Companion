import { paintHero } from "./mannequin";
import { pixelTools } from "./pixelPortrait";
import { rarity } from "./rarity";
import type { Item } from "./equipment";
import type { Look } from "./portraitStyle";
import type { HeroState } from "./heroState";

// Keep the expensive polygon work on a few reusable poses. Live particles
// are composited separately and never enter saved JPEGs or PNGs.
export function liveHero(
  canvas: HTMLCanvasElement,
  look: Look,
  worn: Item[],
  state?: HeroState,
  antitoxin = false,
) {
  const ctx = canvas.getContext("2d")!;
  const poses = new Map<number, HTMLCanvasElement>();
  const weapon = worn.find((i) => i.kind === "weapon");
  const glow =
    weapon &&
    (rarity(weapon) !== "common" ||
      state?.blessed ||
      (weapon.id === "staff" && look.job === 2));
  const asleep = state?.down || state?.dead;
  const fixed = asleep || state?.frozen;
  const { star, disc, r, line } = pixelTools(ctx);
  const colors = [
    state?.poisoned && "a1ee4a",
    state?.burning && "ff7c37",
    state?.magic && "83d9ff",
    state?.blessed && "ffe475",
    state?.frozen && "c3adff",
    antitoxin && "70f6c2",
    state?.hurt && "ff6887",
  ].filter((c): c is string => !!c);
  let prev = -1;
  function draw(t: number) {
    const lift = fixed ? 0 : Number(t % 28 >= 9 && t % 28 < 21);
    const blink = !!asleep || t % 37 === 23;
    const sway = fixed
      ? 0
      : [0, 1, 2, 3, 2, 1, 0, -1, -2, -1][Math.floor(t / 2) % 10];
    const key = (sway + 2) * 4 + lift * 2 + Number(blink);
    if (prev === key && !glow && !colors.length) return;
    prev = key;
    let pose = poses.get(key);
    if (!pose) {
      pose = document.createElement("canvas");
      pose.width = pose.height = 112;
      paintHero(pose.getContext("2d")!, look, worn, {
        blink,
        lift,
        sway,
        hurt: !!state?.hurt,
      });
      poses.set(key, pose);
    }
    ctx.clearRect(0, 0, 112, 112);
    ctx.drawImage(pose, 0, 0);
    if (state?.dead) {
      disc("24172f", 56, 94, 10);
      disc("f8edda", 56, 92, 6, 5);
      r("f8edda", 52, 95, 9, 4);
      for (const x of [52, 57]) r("24172f", x, 91, 3, 3);
      for (const x of [54, 57]) r("24172f", x, 97, 1, 2);
      return;
    }
    const small = look.race === 3,
      dwarf = look.race === 2;
    if (glow) {
      const hue = state?.blessed ? "ffe373" : "6ae5ff";
      const x = small ? 36 : dwarf ? 25 : 29;
      const y =
        (small ? 57 : dwarf ? 42 : 31) -
        lift +
        (weapon.id === "dagger" ? 20 : 0);
      disc(hue + "28", x, y, 9 + Math.round(2 * Math.sin(t / 3)), 14);
      disc(hue + "4a", x, y, 6, 10);
      star("fafffc", x, y + 5 - (t % 11));
      for (let i = 0; i < 4; i++)
        star(hue, x + (i % 2 ? 7 : -6), y + 9 - ((t + i * 6) % 24));
    }
    if (state?.hurt) {
      line("ff6557", 46, 74, 42, 79, 44, 82);
      disc("c62642", 44, 83, 2);
    }
    if (colors.length) {
      for (let i = 0; i < 12; i++) {
        const c = colors[i % colors.length];
        const x = 56 + (i % 2 ? 1 : -1) * ((small ? 24 : 35) + ((i * 7) % 14));
        const y = 95 - ((13 * i + t) % 66);
        if (i % 3) star(c, x, y);
        else {
          disc(c + "55", x, y, 3);
          r(c, x - 1, y - 1, 2, 2);
        }
      }
    }
  }
  draw(0);
  if (state?.dead || (fixed && !glow && !colors.length)) return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false,
    stopped = false,
    timer: number | undefined,
    frame = 0;
  function sync() {
    if (stopped) return;
    window.clearInterval(timer);
    if (!visible || document.hidden || motion.matches) {
      frame = 0;
      draw(0);
      // The visible canvas already holds the still frame.
      poses.clear();
    } else {
      timer = window.setInterval(() => draw(++frame), 125);
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(canvas);
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  return () => {
    stopped = true;
    window.clearInterval(timer);
    observer.disconnect();
    motion.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
  };
}
