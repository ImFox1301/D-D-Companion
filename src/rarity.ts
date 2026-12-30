import type { Item } from "./equipment";

export const rarities = {
  common: "Обычный",
  uncommon: "Необычный",
  rare: "Редкий",
  veryRare: "Очень редкий",
  legendary: "Легендарный",
  artifact: "Артефакт",
};
export type Rarity = keyof typeof rarities;
export function isRarity(value: unknown): value is Rarity {
  return typeof value === "string" && Object.hasOwn(rarities, value);
}
const grades = new Map<string, Rarity>([
  ["greater", "uncommon"],
  ["superior", "rare"],
  ["supreme", "veryRare"],
  ["arcane", "uncommon"],
]);
// Existing packs have no rarity metadata. A visual grade never affects rolls.
export function rarity(item: Item): Rarity {
  if (isRarity(item.rarity)) return item.rarity;
  if (item.kind === "weapon") {
    if (/\+3\b/.test(item.name)) return "veryRare";
    if (/\+2\b/.test(item.name)) return "rare";
    if (/\+1\b|магическ|зачарован|руническ/i.test(item.name)) return "uncommon";
  }
  return grades.get(item.id) ?? "common";
}
