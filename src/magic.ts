import type { Character } from "./rules";
import { mod, signed } from "./rules";
import type { Bag } from "./equipment";
export type Spell = {
  id: string;
  name: string;
  level: number;
  kind: "attack" | "save" | "heal" | "direct" | "manual";
  formula?: string;
  stat: number;
  desc: string;
};
const wizard: Spell[] = [
  {
    id: "fire",
    name: "Огненный снаряд",
    kind: "attack",
    level: 0,
    stat: 3,
    formula: "1к10",
    desc: "Огонь · 120 фт.",
  },
  {
    id: "frost",
    name: "Луч холода",
    kind: "attack",
    level: 0,
    stat: 3,
    formula: "1к8",
    desc: "Холод · 60 фт. При попадании скорость −10 фт. до вашего следующего хода.",
  },
  {
    id: "shock",
    name: "Шокирующее прикосновение",
    kind: "attack",
    level: 0,
    stat: 3,
    formula: "1к8",
    desc: "Электричество · касание. Преимущество против металлического доспеха. Цель теряет реакцию до своего хода.",
  },
  {
    id: "hand",
    name: "Волшебная рука",
    kind: "manual",
    level: 0,
    stat: 3,
    desc: "Управление предметом до 10 фунтов в пределах 30 фт.",
  },
  {
    id: "missile",
    name: "Волшебная стрела",
    kind: "direct",
    level: 1,
    stat: 3,
    formula: "3к4+3",
    desc: "Три дротика по одной цели · 120 фт. При разделении целей примените вручную.",
  },
  {
    id: "chromatic",
    name: "Луч болезни",
    kind: "attack",
    level: 1,
    stat: 3,
    formula: "2к8",
    desc: "Яд · 60 фт. После попадания мастер проверяет Телосложение против отравления.",
  },
  {
    id: "sleep",
    name: "Сон",
    kind: "manual",
    level: 1,
    stat: 3,
    desc: "5к8 ОЗ существ от меньшего к большему. Область радиусом 20 фт.",
  },
  {
    id: "armor",
    name: "Доспехи мага",
    kind: "manual",
    level: 1,
    stat: 3,
    desc: "Касание. КД без доспехов равен 13 + модификатор Ловкости до короткого или длительного отдыха.",
  },
  {
    id: "wave",
    name: "Волна грома",
    kind: "manual",
    level: 1,
    stat: 3,
    desc: "Куб 15 фт. Спасбросок Телосложения. 2к8 звуком и отталкивание на 10 фт., при успехе половина без отталкивания.",
  },
  {
    id: "hands",
    name: "Огненные ладони",
    kind: "manual",
    level: 1,
    stat: 3,
    desc: "Конус 15 фт. 3к6 огнём, успешный спасбросок Ловкости уменьшает урон вдвое.",
  },
];
const cleric: Spell[] = [
  {
    id: "flame",
    name: "Священное пламя",
    kind: "save",
    level: 0,
    stat: 4,
    formula: "1к8",
    desc: "Излучение · 60 фт. Спасбросок Ловкости отменяет урон.",
  },
  {
    id: "guidance",
    name: "Указание",
    kind: "manual",
    level: 0,
    stat: 4,
    desc: "+1к4 к одной проверке характеристики. Концентрация до минуты.",
  },
  {
    id: "light",
    name: "Свет",
    kind: "manual",
    level: 0,
    stat: 4,
    desc: "Предмет испускает яркий свет на 20 фт. и тусклый ещё на 20 фт.",
  },
  {
    id: "cure",
    name: "Лечение ран",
    kind: "heal",
    level: 1,
    stat: 4,
    formula: "1к8",
    desc: "Касание. Восстанавливает ОЗ с модификатором Мудрости.",
  },
  {
    id: "bolt",
    name: "Направляющий снаряд",
    kind: "attack",
    level: 1,
    stat: 4,
    formula: "4к6",
    desc: "Излучение · 120 фт. Следующая атака по цели до конца вашего следующего хода с преимуществом.",
  },
  {
    id: "inflict",
    name: "Нанесение ран",
    kind: "attack",
    level: 1,
    stat: 4,
    formula: "3к10",
    desc: "Некротический урон · касание.",
  },
  {
    id: "bless",
    name: "Благословение",
    kind: "manual",
    level: 1,
    stat: 4,
    desc: "До трёх целей. +1к4 к атакам и спасброскам, концентрация до минуты.",
  },
  {
    id: "bane",
    name: "Порча",
    kind: "manual",
    level: 1,
    stat: 4,
    desc: "До трёх целей. Спасбросок Харизмы, при провале −1к4 к атакам и спасброскам.",
  },
  {
    id: "command",
    name: "Приказ",
    kind: "manual",
    level: 1,
    stat: 4,
    desc: "Цель выполняет однословный приказ при провале спасброска Мудрости.",
  },
];
export function spellbook(h: Character, bag: Bag) {
  const list =
    h.classId === "wizard" ? wizard : h.classId === "cleric" ? cleric : [];
  const options = list.filter((s) => s.level === 1);
  const count = Math.min(
    options.length,
    Math.max(1, h.level + mod(h.values[h.classId === "wizard" ? 3 : 4])),
  );
  const prepared = bag.prepared ?? options.slice(0, count).map((s) => s.id);
  const elf =
    h.race === "elf"
      ? wizard.filter(
          (s) => !s.level && (h.classId !== "wizard" || s.id === "hand"),
        )
      : [];
  const racial = elf.find((s) => s.id === bag.elfSpell) ?? elf[0];
  const spells = list.filter((s) =>
    s.level ? prepared.includes(s.id) : s.id !== "hand",
  );
  if (racial) spells.push(racial);
  return { options, prepared, count, elf, racial, spells };
}
export function spellStats(s: Spell, h: Character) {
  const m = mod(h.values[s.stat]);
  return {
    bonus: m + 2,
    dc: 10 + m,
    formula:
      s.formula && s.kind === "heal" && m ? s.formula + signed(m) : s.formula,
  };
}
