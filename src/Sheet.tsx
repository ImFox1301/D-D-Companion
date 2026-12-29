import { Features } from "./Progress";
import { SkillSheet } from "./Training";
import { Castle, Heart, Shield } from "lucide-react";
import { type Choices, races, stats, mod, signed, sheet } from "./rules";
export function Portrait({
  race,
  photo,
}: {
  race: Choices["race"];
  photo?: string;
}) {
  if (photo)
    return (
      <img
        className="avatar"
        alt="Фото персонажа"
        src={"/api/portrait/" + photo}
      />
    );
  return (
    <span
      className="avatar"
      style={{ backgroundPosition: (races[race].portrait * 100) / 3 + "% 97%" }}
    />
  );
}
export function DemoLink() {
  if (import.meta.env.VITE_DISABLE_DEMO === "1") return null;
  return (
    <a href="#demo">
      <Castle />
      Демокампания
    </a>
  );
}
export function Summary({ hero }: { hero: ReturnType<typeof sheet> }) {
  return (
    <>
      <div className="summary">
        <Heart /> {hero.hp} ОЗ <Shield /> КД {hero.ac}
      </div>
      <div className="numbers">
        {stats.map((s, i) => (
          <div key={s}>
            {s.slice(0, 3).toUpperCase()} <b>{hero.values[i]}</b>{" "}
            {signed(mod(hero.values[i]))}
          </div>
        ))}
      </div>
      {"id" in hero && <Features h={hero as import("./rules").Character} />}{" "}
      <SkillSheet hero={hero} />
      <h3>Основные атаки</h3>
      {hero.attacks.map((a) => (
        <p key={a}>{a}</p>
      ))}
      {hero.items.includes("Щит") &&
        hero.items.some((i) => /лук|арбалет/.test(i)) && (
          <p>Для стрельбы снимите щит (−2 КД).</p>
        )}
    </>
  );
}
