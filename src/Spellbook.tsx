import type { Member } from "./rooms";
import { spellbook, spellStats } from "./magic";
import { signed } from "./rules";
export function Spellbook({
  owner,
  mine,
  busy,
  save,
}: {
  owner: Member;
  mine: boolean;
  busy: boolean;
  save: (args: Record<string, unknown>) => void;
}) {
  const { character: h, bag } = owner;
  const { spells, elf, racial, prepared, options, count } = spellbook(h, bag);
  if (!spells.length) return null;
  return (
    <details className="gates">
      <summary>Магия · {spells.length}</summary>
      {spells.map((s) => {
        const stat = spellStats(s, h);
        return (
          <p key={s.id}>
            <b>{s.name}</b> ·{" "}
            {s.level ? "I круг" : s === racial ? "Заговор эльфа" : "Заговор"}{" "}
            {stat.formula}{" "}
            {s.kind === "attack"
              ? " · к20" + signed(stat.bonus)
              : s.kind === "save"
                ? " · Сл " + stat.dc
                : ""}
            <br />
            {s.desc}
          </p>
        );
      })}
      {mine && !busy && (
        <form
          key={prepared.join() + racial?.id}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            save({
              prepared: data.getAll("prepared"),
              elfSpell: data.get("elfSpell"),
            });
          }}
        >
          {elf.length > 0 && (
            <label>
              Заговор высшего эльфа
              <select name="elfSpell" defaultValue={racial?.id}>
                {elf.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {count > 0 && (
            <>
              <p>Подготовьте до {count} заклинаний после длительного отдыха</p>
              {options.map((s) => (
                <label key={s.id} className="pack-check">
                  <input
                    type="checkbox"
                    name="prepared"
                    value={s.id}
                    defaultChecked={prepared.includes(s.id)}
                  />
                  {s.name}
                </label>
              ))}
            </>
          )}
          <button>Подготовить магию</button>
        </form>
      )}
    </details>
  );
}
