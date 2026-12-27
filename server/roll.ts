import { randomInt } from "node:crypto";
import { dice } from "../src/dice.js";

export function throwDice(formula: string) {
  const parsed = dice(formula);
  if (!parsed)
    throw Object.assign(Error("Проверьте формулу броска"), { statusCode: 400 });
  return parsed.groups.map(({ count, sides }) => {
    let sum = 0;
    for (let i = 0; i < count; i++) sum += randomInt(1, sides + 1);
    return sum;
  });
}
