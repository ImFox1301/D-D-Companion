import {
  drawNeckline,
  pixelTools,
  paint,
  renderPortrait,
} from "./pixelPortrait";
import {
  ancestry,
  jobs,
  cloaks,
  skin,
  physiqueOf,
  type Look,
} from "./portraitStyle";
import { base, startingGear, type Item } from "./equipment";
import { classes, defaultPhysique, type Choices, type Physique } from "./rules";

const ink = "140e21",
  gold = "de9439",
  glint = "ffe991",
  white = "fffce6",
  brown = "61303a",
  leather = "ad5939";
const metal = ["26243e", "464b71", "828eb3", "c3d6e5", "f0feff"];
const hide = ["301729", "5e2a2a", "99432b", "ce713d", "ffbd69"];
const scales = ["102436", "20516b", "238391", "6ac6c5", "c0fff0"];

// Shoulder and waist are half-widths on the 96px drawing grid.
type Size = Record<
  "width" | "height" | "shoulder" | "waist" | "stance",
  number
>;
const sizes: Record<Physique["sex"], Record<Choices["race"], Size>> = {
  male: {
    elf: { width: 90, height: 102, shoulder: 25, waist: 11, stance: 9 },
    human: { width: 96, height: 94, shoulder: 31, waist: 16, stance: 12 },
    dwarf: { width: 96, height: 77, shoulder: 35, waist: 21, stance: 15 },
    halfling: { width: 68, height: 61, shoulder: 29, waist: 17, stance: 11 },
  },
  female: {
    elf: { width: 88, height: 99, shoulder: 23, waist: 9, stance: 9 },
    human: { width: 94, height: 89, shoulder: 27, waist: 12, stance: 11 },
    dwarf: { width: 96, height: 74, shoulder: 32, waist: 16, stance: 14 },
    halfling: { width: 66, height: 58, shoulder: 25, waist: 13, stance: 10 },
  },
};

// Synchronous rendering reuses one scratch layer across inventory updates.
let formLayer: HTMLCanvasElement | undefined;
let faceLayer: HTMLCanvasElement | undefined;
function scratch(width: number, height: number) {
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  return layer;
}

function proportions(race: Choices["race"], physique: Physique) {
  const size = sizes[physique.sex][race];
  const step =
    physique.build === "strong" ? 1 : physique.build === "slim" ? -1 : 0;
  return {
    ...size,
    shoulder: Math.min(35, size.shoulder + 3 * step),
    waist: Math.max(8, size.waist + 3 * step),
    stance: size.stance + step,
  };
}

export function paintHero(
  ctx: CanvasRenderingContext2D,
  look: Look,
  equipment?: Item[],
  pose?: { blink: boolean; lift: number; sway: number; hurt: boolean },
) {
  const face = (faceLayer ??= scratch(64, 64));
  const art = face.getContext("2d")!;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 112, 112);
  if (!equipment) {
    paint(art, look, "landscape");
    ctx.drawImage(face, 0, 0, 112, 112);
  }
  let worn = equipment;
  let carried: string[] = [];
  if (!worn) {
    // The avatar has its own cosmetic outfit. A live bag takes precedence, even when empty.
    const gear = startingGear(classes[jobs[look.job]].kits[look.garb]);
    carried = Object.keys(gear.items);
    worn = base.filter(
      (i) =>
        gear.equipped.includes(i.id) &&
        (look.weapon || (i.kind !== "weapon" && !i.shield)),
    );
  }
  const race = ancestry[look.race];
  const physique = physiqueOf(look);
  const size = proportions(race, physique);
  const { disc } = pixelTools(ctx);
  disc("100c20", 56, 102, Math.round(size.width * 0.42), 6);
  disc("362348", 56, 101, Math.round(size.width * 0.37), 4);
  const layer = (formLayer ??= scratch(96, 103));
  const form = layer.getContext("2d")!;
  form.clearRect(0, 0, 96, 103);
  drawForm(form, worn, carried, size, physique, look, pose?.sway, pose?.lift);
  const width = Math.round(size.width * (race === "dwarf" ? 0.88 : 0.82));
  const height = size.height;
  ctx.drawImage(
    layer,
    0,
    0,
    96,
    103,
    Math.round(56 - width / 2),
    103 - height,
    width,
    height,
  );
  art.clearRect(0, 0, 64, 64);
  paint(art, look, "head", pose?.blink);
  if (pose?.hurt) {
    const { line, r } = pixelTools(art);
    line("a42648", 37, 33, 34, 36, 35, 39);
    line("ff6a63", 38, 33, 36, 36);
    r("c83348", 34, 39, 2, 2);
  }
  const head = race === "halfling" ? 30 : race === "dwarf" ? 40 : 44;
  const chin = 103 - Math.round(height * 0.605) - (pose?.lift ?? 0);
  ctx.drawImage(
    face,
    54 - head / 2,
    chin - Math.round(head * 0.69),
    head,
    head,
  );
  ctx.restore();
}

export function renderAvatar(look: Look, size = 320) {
  if (!look.frame) return renderPortrait(look, size);
  const source = document.createElement("canvas");
  source.width = source.height = 112;
  paintHero(source.getContext("2d")!, look);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, size, size);
  return canvas;
}

export function paintMannequin(
  ctx: CanvasRenderingContext2D,
  race: Choices["race"],
  worn: Item[],
  carried: string[],
  physique: Physique = defaultPhysique,
) {
  const { r, disc, star } = pixelTools(ctx);
  ctx.clearRect(0, 0, 96, 112);
  ctx.save();
  // Raised basalt plinth, rim light and contact shadow.
  disc(ink, 48, 104, 40, 7);
  disc("433556", 48, 103, 39, 7);
  disc("9b7990", 48, 101, 39, 7);
  disc("5b496d", 48, 101, 37, 6);
  disc("291d40", 48, 101, 31, 5);
  for (const x of [19, 31, 47, 63, 75])
    r(gold, x, x === 19 || x === 75 ? 106 : 108, 3);
  for (let i = 0; i < 28; i++)
    r(i % 3 ? "9773ac" : "fce49a", (i * 31 + 2) % 96, (i * i * 3 + 13) % 91);
  star(glint, 84, 12);
  star("d6cdff", 15, 9);
  star("d6cdff", 90, 85);
  // Keep the soles on row 101. Scale equipment and the faceless form together.
  formLayer ??= scratch(96, 103);
  const form = formLayer.getContext("2d")!;
  form.clearRect(0, 0, 96, 103);
  const size = proportions(race, physique);
  drawForm(form, worn, carried, size, physique);
  const { width, height } = size;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    formLayer,
    0,
    6,
    96,
    97,
    (96 - width) / 2,
    103 - height,
    width,
    height,
  );
  ctx.restore();
}

function drawForm(
  ctx: CanvasRenderingContext2D,
  worn: Item[],
  carried: string[],
  { shoulder, waist, stance }: Size,
  { sex, fantasy }: Physique,
  look?: Look,
  sway = 0,
  lift = 0,
) {
  const { r, line, poly, shape, disc, star } = pixelTools(ctx);
  const mage = look ? jobs[look.job] === "wizard" : carried.includes("book");
  const cleric = look
    ? jobs[look.job] === "cleric"
    : carried.includes("symbol");
  const fabric =
    cloaks[
      look?.cloak ?? (mage ? 0 : cleric ? 3 : carried.includes("tools") ? 2 : 1)
    ];
  const [, dark, mid, light, trim] = fabric;
  const armor = worn.find((i) => i.kind === "armor" && !i.shield);
  const weapon = worn.find((i) => i.kind === "weapon");
  const shield = worn.some((i) => i.shield);
  const id = weapon?.id;
  const [shadow, base, tone, edge, highlight] = !armor
    ? [dark, mid, light, trim, white]
    : armor.id === "scale"
      ? scales
      : armor.dex === "full" || armor.id === "hide"
        ? hide
        : metal;
  const ground = 101;
  // Face left. The centre of the breastplate sits forward of the spine.
  const inset = 31 - shoulder;
  const front = 48 - Math.round(waist * 0.29) - 1;
  const left = 48 - waist,
    right = 48 + waist;
  const fitted = sex === "female";
  const hem = stance + (fitted ? 9 : 10);
  const trail = 48 + shoulder + 7 + sway;
  const farArm = 18 + Math.round(inset * 0.65);
  const nearArm = 68 - Math.round(inset * 0.8);
  const grip = Math.max(-1, farArm - 18);
  // The outer fold of the cloak trails behind the near shoulder.
  shape(
    dark,
    32,
    41,
    59,
    39,
    trail - 11,
    60,
    trail,
    94 - Math.max(0, sway),
    trail - 12,
    92,
    58,
    98,
    35,
    92,
    farArm + 4,
    88,
  );
  poly(mid, 56, 44, trail - 14, 60, trail - 2, 92, trail - 12, 89, 61, 72);
  poly(light, trail - 14, 68, trail - 3, 91, trail - 9, 88);
  line(trim, trail - 14, 62, trail - 2, 92, trail - 12, 90, 60, 96);
  line(mid, 61, 63, 68, 86, 66, 92);
  // Spare ranged weapon and ammunition hang behind the shoulders.
  const bow = carried.find(
    (w) => w === "longbow" || w === "shortbow" || w === "lightcrossbow",
  );
  if (bow && bow !== id && (!look || look.weapon)) {
    ctx.save();
    ctx.translate(3 - Math.round(inset * 0.65), 2);
    const tip = bow === "shortbow" ? 24 : 15;
    for (let i = 0; i < 3; i++) {
      const x = 65 + i * 5,
        y = tip + 4 - (i % 2) * 4;
      line(gold, 58 + i * 4, 51, x, y);
      poly(
        i === 1 ? trim : "ed734b",
        x - 3,
        y,
        x,
        y + 2,
        x + 3,
        y,
        x + 1,
        y + 7,
        x - 2,
        y + 8,
      );
      r(white, x, y, 1, 6);
    }
    if (bow === "lightcrossbow") {
      shape(leather, 63, 38, 77, 24, 80, 27, 65, 51);
      line(gold, 67, 41, 78, 27);
      line(ink, 63, 21, 76, 28, 85, 40, 66, 42, 63, 21);
      line(edge, 62, 20, 77, 27, 86, 40);
    } else {
      line("e2d6c6", 77, tip - 3, 58, 87);
      for (let a = 0; a < 5; a++)
        line(
          [ink, brown, leather, glint, ink][a],
          76 + a,
          tip - 3,
          75 + a,
          tip + 3,
          83 + a,
          tip + 16,
          83 + a,
          51,
          72 + a,
          72,
          58 + a,
          87,
        );
    }
    ctx.restore();
  }
  // Far arm behind the torso. Its glove and weapon project ahead of the belt.
  ctx.save();
  ctx.translate(farArm, -lift);
  shape(shadow, 2, 50, 13, 44, 25, 48, 16, 62, 6, 69, -2, 65);
  shape(base, 1, 51, 6, 43, 15, 40, 22, 44, 15, 51, 6, 54);
  poly(tone, 3, 50, 7, 44, 14, 42, 19, 44, 11, 47);
  line(edge, 4, 48, 8, 44, 13, 42);
  line(gold, 2, 51, 7, 52, 15, 49);
  shape(brown, -2, 56, 9, 58, 7, 66, -3, 64);
  line(leather, 0, 59, 7, 60, 6, 63);
  line(gold, -1, 57, 8, 59);
  ctx.restore();

  // Both toes point left. The receding boot is higher, narrower and in shadow.
  for (const near of [false, true]) {
    const x = near ? 48 + stance : 46 - stance;
    const floor = near ? ground : ground - 5;
    const w = near ? 7 : 6;
    const toe = x - (near ? 12 : 14);
    shape(
      ink,
      x - w,
      74,
      x + w,
      74,
      x + w,
      floor + 1,
      toe,
      floor + 1,
      toe,
      floor - 3,
      x - w,
      floor - 6,
    );
    r("382538", x - w + 1, 75, 2 * w - 1, floor - 77);
    poly(
      near ? leather : brown,
      toe + 1,
      floor - 2,
      x - w + 1,
      floor - 6,
      x + w - 1,
      floor - 5,
      x + w - 1,
      floor,
      toe + 1,
      floor,
    );
    line(
      near ? "f6ae66" : leather,
      toe + 2,
      floor - 3,
      x - w,
      floor - 5,
      x - 1,
      floor - 5,
    );
    line(shadow, x + 2, floor - 5, x + 3, floor);
    shape(
      shadow,
      x - w,
      floor - 16,
      x + w,
      floor - 14,
      x + w - 1,
      floor - 7,
      x - w + 1,
      floor - 9,
    );
    poly(
      near ? tone : base,
      x - w + 1,
      floor - 15,
      x + w - 2,
      floor - 13,
      x + w - 3,
      floor - 10,
      x - w + 1,
      floor - 11,
    );
    line(near ? edge : tone, x - w + 1, floor - 14, x - 1, floor - 13);
    line(gold, x - w + 1, floor - 9, x + 2, floor - 7, x + w - 1, floor - 8);
  }
  const back = 48 + hem + 2;
  const skirt = mage ? 95 : 84;
  shape(
    mid,
    left,
    64,
    right,
    65,
    back,
    skirt,
    front + 9,
    82,
    front,
    86,
    front - 6,
    80,
    48 - hem,
    skirt - 5,
  );
  poly(light, left, 71, front + 2, 71, front - 5, 79, 50 - hem, skirt - 7);
  poly(dark, right - 3, 68, back - 1, skirt - 2, front + 10, 81);
  line(
    gold,
    50 - hem,
    skirt - 6,
    front - 6,
    78,
    front,
    84,
    front + 9,
    80,
    back - 2,
    skirt - 2,
  );
  // Rounded side panels of the doublet over the upper legs.
  if (fitted) {
    for (const k of [-1, 1]) {
      const x = (w: number) => front + k * w + (k === 1 ? 5 : 2);
      // In three-quarter view the near panel shows more of the curve.
      const hip = hem + (fantasy ? (k === 1 ? 2 : 1) : 0);
      const bottom = (fantasy ? 84 : 83) + (k === 1 ? 1 : -2);
      shape(
        dark,
        x(waist - 2),
        68,
        x(hip - 4),
        71,
        x(hip),
        76,
        x(hip),
        bottom - 5,
        x(hip - 4),
        bottom,
        x(8),
        bottom - 1,
        x(4),
        75,
      );
      poly(
        mid,
        x(waist - 1),
        70,
        x(hip - 5),
        72,
        x(hip - 1),
        76,
        x(hip - 3),
        bottom - 5,
        x(11),
        bottom - 3,
        x(7),
        77,
      );
      poly(
        light,
        x(waist),
        72,
        x(hip - 5),
        73,
        x(hip - 3),
        76,
        x(hip - 6),
        78,
        x(10),
        78,
      );
      line(
        gold,
        x(hip - 1),
        bottom - 6,
        x(hip - 5),
        bottom - 2,
        x(10),
        bottom - 3,
      );
      if (fantasy) line(trim, x(hip - 7), 74, x(hip - 4), 76, x(hip - 4), 77);
    }
  }
  // The near flank turns away from the light. The seam follows the clasp.
  ctx.save();
  ctx.translate(0, -lift);
  const chest = Math.max(12, shoulder - 11);
  const far = 48 - chest;
  const side = 48 + chest;
  shape(
    base,
    far,
    44,
    front,
    39,
    side,
    48,
    right,
    66,
    right - 2,
    74,
    left + 2,
    73,
    left,
    63,
  );
  poly(tone, far + 1, 45, front, 43, 53, 49, 51, 68, left + 1, 65);
  poly(edge, far + 2, 46, front + 3, 45, front, 54, left + 2, 60);
  poly(shadow, side - 4, 51, side, 48, right, 66, right - 1, 69, right - 6, 67);
  if (armor && ["chain", "chainshirt", "ring", "scale"].includes(armor.id)) {
    const scale = armor.id === "scale",
      size = scale ? 6 : 4;
    for (let y = 51; y <= 65; y += size - 1)
      for (let x = left + (y % 2) * 2; x + size - 1 <= right - 3; x += size) {
        line(
          shadow,
          x,
          y,
          x + 1,
          y + size - 2,
          x + size - 2,
          y + size - 2,
          x + size - 1,
          y,
        );
        r(x < front ? highlight : edge, x + 1, y, size - 2);
        if (scale) r(edge, x + 1, y + 1, 2, 2);
      }
  } else if (armor) {
    line(shadow, left + 2, 50, front, 58, right - 2, 50);
    line(edge, left + 4, 53, front, 60, right - 4, 53);
    line(edge, front, 61, front, 67);
    for (const x of [left + 2, left + 6, right - 7, right - 3])
      r(glint, x, 63, 2, 2);
  } else {
    poly(dark, 38, 46, 56, 46, front, 66);
    line(glint, 36, 46, front, 66, 59, 46);
  }
  if (!fitted && fantasy) {
    // Contoured front guard, below the belt and behind the pouch.
    ctx.save();
    ctx.translate(front - 48, 0);
    shape(shadow, 37, 73, 48, 70, 59, 73, 56, 83, 52, 89, 44, 89, 40, 83);
    poly(base, 39, 74, 48, 72, 57, 74, 54, 83, 48, 88, 42, 83);
    poly(tone, 40, 75, 47, 74, 53, 78, 52, 82, 47, 86, 42, 82);
    poly(edge, 42, 77, 46, 75, 48, 77, 46, 82, 43, 81);
    line(shadow, 40, 75, 48, 78, 56, 75);
    line(gold, 40, 74, 48, 77, 56, 74);
    line(edge, 48, 78, 48, 85);
    line(gold, 39, 74, 42, 82, 48, 87, 54, 82, 57, 74);
    r(highlight, 43, 78, 3, 2);
    ctx.restore();
  }
  shape(brown, left - 1, 65, right + 1, 68, right, 74, front, 73, left, 71);
  line(leather, left + 1, 67, front, 68, right - 2, 70);
  line(gold, left + 1, 66, front, 67, right - 1, 69);
  r(gold, front - 4, 66, 9, 7);
  r(glint, front - 4, 66, 7, 2);
  r(ink, front - 2, 68, 5, 3);
  r(trim, front, 68, 2, 3);
  const pouch = Math.max(front + 6, right - 12);
  shape(brown, pouch, 68, pouch + 9, 69, pouch + 8, 78, pouch, 77);
  r(leather, pouch + 1, 70, 7, 4);
  r(glint, pouch + 4, 73, 2, 2);
  // The fitted breastplate overlaps the inner sleeves, under the clasp.
  if (fitted) {
    const accent = fantasy ? 1 : 0;
    const wide = Math.round(waist / 4) + 4 + accent;
    const depth = 6 + accent;
    for (const side of [-1, 1]) {
      const radius = side < 0 ? wide - 2 : wide;
      const x = front + side * radius;
      ctx.save();
      // Keep the lower trim clear of the belt as the plate grows.
      ctx.translate(0, side - accent);
      disc(shadow, x, 58, radius, depth);
      disc(base, x, 57, radius - 1, depth - 1);
      disc(side < 0 ? base : tone, x - 1, 56, radius - 2, depth - 3);
      line(edge, x - radius + 3, 56, x - 2, 59 - depth, x + 1, 59 - depth);
      r(highlight, x - 3, 60 - depth, 3, 2);
      line(
        gold,
        x - radius + 2,
        55 + depth,
        x - 2,
        57 + depth,
        x + 2,
        57 + depth,
        x + radius - 2,
        55 + depth,
      );
      ctx.restore();
    }
  }
  // The near pauldron overlaps the chest and projects beyond the forearm.
  ctx.save();
  ctx.translate(nearArm, 0);
  shape(shadow, -9, 51, 7, 48, 9, 65, 2, 75, -10, 71, -5, 61);
  poly(tone, -5, 56, 5, 55, 5, 63, -7, 68);
  shape(base, -13, 52, -9, 46, -2, 43, 7, 46, 12, 56, 5, 61, -6, 59);
  poly(tone, -11, 52, -7, 47, -2, 45, 5, 47, 8, 54, 1, 56, -6, 55);
  line(edge, -10, 52, -6, 47, -1, 45, 4, 47);
  poly(shadow, 6, 48, 11, 56, 6, 59, 3, 58, 7, 55);
  line(gold, -12, 53, -6, 58, 4, 60, 11, 56);
  line(glint, -11, 53, -5, 57, 0, 58);
  r(highlight, -6, 48, 4, 2);
  shape(brown, -7, 62, 7, 65, 2, 74, -12, 71);
  poly(leather, -6, 63, 4, 66, 1, 71, -10, 69);
  line(gold, -7, 63, 5, 66);
  r(glint, -6, 63, 3);
  ctx.restore();
  if (look) {
    const [, shade, , tone] = skin[look.skin];
    shape(shade, 40, 32, 56, 32, 56, 39, 62, 43, 48, 50, 34, 43, 40, 39);
    poly(tone, 41, 38, 53, 40, 48, 47, 38, 42);
  } else {
    // Turned brass finial, lacquered wood and linen neck of a tailor's form.
    shape(brown, 40, 30, 56, 30, 56, 38, 63, 43, 48, 50, 33, 43, 40, 38);
    poly("aa745a", 41, 32, 54, 32, 55, 39, 61, 43, 48, 48, 35, 43, 41, 38);
    poly("e9be87", 41, 32, 50, 32, 50, 44, 44, 45, 37, 43, 41, 38);
    r("ffe1ad", 42, 33, 3, 7);
    for (let y = 35; y < 46; y += 3) r("875441", 43, y, 1, 2);
    disc(ink, 48, 31, 11, 4);
    disc(brown, 48, 31, 10, 3);
    disc(gold, 48, 30, 10, 2);
    line(glint, 39, 30, 43, 29, 53, 29);
    shape(brown, 42, 30, 46, 25, 46, 21, 50, 21, 50, 25, 54, 30);
    r(gold, 46, 24, 3, 5);
    r(glint, 46, 25, 1, 4);
    disc(ink, 48, 20, 5);
    disc(brown, 48, 20, 4);
    disc(gold, 47, 19, 3);
    r(glint, 45, 18, 3, 2);
    r(white, 46, 17, 2);
    r(ink, 43, 24, 11, 3);
    r(gold, 44, 25, 9);
    r(glint, 45, 25, 3);
  }
  if (fitted && fantasy) {
    const surface = look
      ? skin[look.skin]
      : ["", brown, "aa745a", "e9be87", "ffe1ad"];
    drawNeckline(ctx, front, 45, surface, fabric, cleric ? "32b6b1" : mid);
  } else {
    // Crooked edge of the collar wraps around to the visible side of the neck.
    shape(dark, 32, 39, front, 45, 62, 40, 59, 49, front, 55, 34, 47);
    poly(mid, 33, 40, front, 46, 59, 42, front + 4, 51, front, 52, 36, 46);
    line(light, 34, 42, front, 47, 56, 44);
    line(gold, 35, 46, front, 53, 58, 47);
    disc(ink, front, 52, 5);
    disc(gold, front, 52, 4);
    disc(cleric ? "32b6b1" : mid, front, 52, 3);
    r(white, front - 2, 50, 2, 2);
    if (cleric) {
      r(gold, front - 1, 54, 3, 9);
      r(glint, front - 5, 57, 11, 2);
    }
  }
  if (id) {
    ctx.save();
    ctx.translate(grip, weapon?.twoHanded ? -1 : -3);
    drawWeapon(ctx, id, trim, ground, weapon?.twoHanded);
    ctx.restore();
  }
  for (const [x, y] of [
    [19 + grip, 66],
    [nearArm - 6, 73],
  ]) {
    disc(ink, x, y, 6, 5);
    disc(brown, x, y, 5, 4);
    r(leather, x - 4, y - 3, 7, 4);
    r("f3a965", x - 3, y - 3, 5);
    r(brown, x - 2, y - 1, 1, 4);
    r(brown, x + 1, y - 1, 1, 4);
    r("e5894c", x + 2, y - 2, 3, 3);
  }
  ctx.save();
  ctx.translate(nearArm - 70, 3);
  if (shield) {
    // Visible thickness along the right rim, with the boss offset towards us.
    shape(ink, 55, 51, 70, 47, 84, 55, 82, 74, 68, 88, 64, 88, 54, 72);
    poly(brown, 68, 49, 83, 55, 81, 73, 68, 87, 64, 87);
    line(gold, 81, 56, 79, 73, 68, 85);
    shape(gold, 54, 51, 67, 46, 80, 54, 78, 73, 64, 87, 53, 72);
    poly(mid, 56, 53, 67, 49, 77, 55, 75, 72, 64, 83, 55, 71);
    poly(dark, 67, 50, 77, 55, 75, 72, 64, 83);
    line(glint, 54, 52, 67, 47, 78, 54);
    line(light, 57, 54, 64, 51, 56, 64);
    poly(gold, 56, 63, 64, 61, 67, 53, 69, 61, 76, 65, 68, 67, 64, 78, 63, 67);
    disc(glint, 66, 64, 4);
    disc("5b2d49", 66, 64, 3);
    disc(trim, 66, 64, 2);
    r(white, 65, 63);
    for (const x of [56, 77]) r(white, x, 55, 2, 2);
  } else if (
    (!look || look.weapon) &&
    !weapon?.twoHanded &&
    carried.includes("book")
  ) {
    ctx.translate(-5, 1);
    shape("783044", 67, 57, 85, 54, 89, 77, 70, 80);
    line(glint, 68, 58, 84, 55, 88, 76, 71, 79, 68, 58);
    line(white, 70, 59, 73, 77);
    poly(gold, 73, 67, 78, 60, 84, 66, 79, 73);
    disc(mid, 79, 66, 3);
    star(trim, 79, 66);
  }
  ctx.restore();
  ctx.restore();
}

function drawWeapon(
  ctx: CanvasRenderingContext2D,
  id: string,
  gem: string,
  ground: number,
  twoHanded?: boolean,
) {
  const { r, line, shape, poly, disc, star } = pixelTools(ctx);
  if (id.includes("bow")) {
    const cross = id.includes("cross"),
      top = cross ? 43 : 24;
    line("ede1bb", 19, top, 21, 95);
    for (let i = 0; i < 4; i++)
      line(
        [ink, leather, gold, ink][i],
        18 + i,
        top,
        6 + i,
        top + 14,
        11 + i,
        63,
        10 + i,
        80,
        20 + i,
        95,
      );
    if (cross) shape(leather, 2, 68, 19, 61, 33, 63, 32, 69, 14, 66);
    line(glint, 5, 55, 19, 69, 23, 75);
    return;
  }
  if (id === "staff") {
    const foot = 23 - Math.round((101 - ground) / 7);
    shape(brown, 10, 30, 14, 29, foot + 2, ground - 1, foot - 2, ground - 1);
    line("ffb065", 11, 31, foot - 1, ground - 2);
    line(glint, 11, 39, 5, 30, 7, 18, 10, 28, 18, 31, 20, 20);
    poly(gold, 5, 27, 12, 33, 20, 27, 15, 38, 11, 41);
    shape("33578c", 7, 20, 13, 10, 19, 21, 13, 30);
    poly("24dbcc", 8, 20, 13, 13, 16, 21, 13, 28);
    line(white, 10, 20, 13, 15);
    star(white, 14, 22);
    for (const y of [41, 44, 57, 78, ground - 5])
      r(gold, Math.round(11 + (y - 32) / 7), y, 5, 2);
    return;
  }
  const mace = ["mace", "morningstar", "flail", "club", "greatclub"].includes(
    id,
  );
  const axe =
    id.includes("axe") ||
    id.includes("hammer") ||
    ["maul", "pick", "halberd"].includes(id);
  const pole = [
    "spear",
    "pike",
    "javelin",
    "glaive",
    "lance",
    "trident",
  ].includes(id);
  const rapier = id === "rapier",
    dagger = id === "dagger",
    short = id === "shortsword";
  const tip = dagger
    ? 44
    : short
      ? 32
      : twoHanded || pole
        ? 7
        : rapier
          ? 16
          : 12;
  const width = rapier ? 1 : dagger ? 3 : twoHanded ? 5 : 4;
  const end = mace ? 36 : axe ? (twoHanded ? 20 : 38) : pole ? 22 : 57;
  for (let i = -2; i <= 2; i++)
    line(
      [ink, leather, gold, brown, ink][i + 2],
      19 + i,
      78,
      17 + i,
      58,
      12 + i,
      end,
    );
  disc(ink, 20, 78, 4);
  disc(gold, 20, 78, 3);
  r(glint, 18, 76, 3, 2);
  if (mace || axe) {
    if (mace) {
      shape(
        "596789",
        3,
        37,
        5,
        30,
        9,
        31,
        12,
        24,
        15,
        30,
        21,
        30,
        19,
        41,
        15,
        45,
        9,
        45,
      );
      poly("bfcede", 5, 36, 7, 31, 11, 33, 9, 42);
      poly("e2f4ff", 12, 29, 15, 33, 14, 43, 12, 42);
      line("a8a1be", 18, 32, 16, 41);
      r(gold, 9, 44, 8, 4);
      r(glint, 9, 44, 6);
    } else {
      const y = end;
      shape(
        "65709b",
        1,
        y - 6,
        12,
        y - 2,
        22,
        y - 6,
        24,
        y + 6,
        13,
        y + 3,
        5,
        y + 9,
        1,
        y + 6,
      );
      poly("d3e6ee", 2, y - 4, 6, y - 2, 6, y + 6, 3, y + 6);
      line(white, 2, y - 3, 3, y + 5);
      r(gold, 10, y - 4, 5, 9);
      r(glint, 10, y - 3, 2, 7);
    }
    return;
  }
  const x = dagger ? 13 : short ? 10 : 7;
  shape(
    "7185ac",
    x,
    tip,
    x + width + 1,
    tip + 8,
    17 + width,
    end,
    17 - width,
    end,
    x - width + 1,
    tip + 8,
  );
  poly(
    "d4ecfa",
    x,
    tip + 2,
    x + 1,
    tip + 8,
    17,
    end - 1,
    18 - width,
    end - 1,
    x - width + 2,
    tip + 8,
  );
  line(white, x, tip + 2, 17, end - 2);
  if (!pole) {
    shape(gold, 7, 56, 16, 57, 26, 52, 24, 58, 17, 61, 8, 60);
    line(glint, 8, 57, 17, 59, 25, 54);
    if (rapier) line(glint, 10, 59, 9, 64, 13, 68, 18, 67, 24, 62, 23, 57);
    disc(ink, 17, 59, 3);
    disc(gem, 17, 59, 2);
    r(white, 16, 58);
  }
}
