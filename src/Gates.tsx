import { ItemSelect } from "./Catalog";
import type { Gate } from "./checks";
import type { Room } from "./rooms";
export function Gates({
  room,
  id,
  value,
  change,
  auto,
  children,
  label = "Условия запуска",
}: {
  room: Room;
  id: string;
  value: Gate;
  change: (g: Gate) => void;
  auto?: boolean;
  children?: React.ReactNode;
  label?: string;
}) {
  const events = [...room.challenges, ...room.battles].filter(
    (e) => e.id !== id && e.phase !== "cancelled",
  );
  const source = room.challenges.find((c) => c.id === value.after);
  return (
    <details className="gates">
      <summary>
        {label}
        {value.after || value.requires ? " · заданы" : ""}
      </summary>
      <label>
        Завершённое событие
        <select
          value={value.after ?? ""}
          onChange={(e) => change({ after: e.target.value, outcome: "" })}
        >
          <option value="">Не требуется</option>
          {events.map((c) => (
            <option key={c.id} value={c.id}>
              {c.location ? c.location + " · " : ""}
              {c.title}
            </option>
          ))}
        </select>
      </label>
      {source && (source.mode === "story" || (!auto && source.dc !== null)) && (
        <label>
          Исход события
          <select
            value={value.outcome ?? ""}
            onChange={(e) => change({ outcome: e.target.value })}
          >
            <option value="">Любой</option>
            {source.mode === "story" ? (
              source.options?.map((o) => <option key={o}>{o}</option>)
            ) : (
              <>
                <option value="success">Успех</option>
                <option value="failure">Провал</option>
              </>
            )}
          </select>
        </label>
      )}
      <ItemSelect
        name="requires"
        label="Предмет у активного героя"
        catalog={room.catalog}
        value={value.requires}
        optional
        onChange={(requires) => change({ requires })}
      />
      {children}
      {value.after &&
        value.requires &&
        !(value as { consumable?: boolean }).consumable && (
          <label>
            Применить
            <select
              value={value.either ? "or" : "and"}
              onChange={(e) => change({ either: e.target.value === "or" })}
            >
              <option value="and">Оба условия</option>
              <option value="or">Любое условие</option>
            </select>
          </label>
        )}
    </details>
  );
}
export function autoLabel(outcome?: string) {
  return outcome === "success"
    ? "Успешно"
    : outcome === "failure"
      ? "Провалено"
      : outcome || "Любой исход";
}
export function AutoSettings({
  battle,
  room,
  value,
  enabled,
  toggle,
  change,
}: {
  battle?: boolean;
  room: Room;
  value: Gate;
  enabled: boolean;
  toggle: (v: boolean) => void;
  change: (v: Gate) => void;
}) {
  const source = room.challenges.find((c) => c.id === value.after);
  return (
    <div className="autoSettings">
      <label className="pack-check">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => toggle(e.target.checked)}
        />
        {battle
          ? "Начать бой автоматически после события"
          : "Начать автоматически после события"}
      </label>
      {enabled &&
        (!value.after ? (
          <small>Выберите предшествующее событие в условиях запуска.</small>
        ) : (
          source &&
          source.mode !== "story" &&
          (source.dc === null ? (
            <small>
              Для выбора исхода задайте сложность проверки «{source.title}».
            </small>
          ) : (
            <label>
              Результат проверки «{source.title}»
              <select
                value={value.outcome ?? ""}
                onChange={(e) => change({ outcome: e.target.value })}
              >
                {["", "success", "failure"].map((k) => (
                  <option key={k} value={k}>
                    {autoLabel(k)}
                  </option>
                ))}
              </select>
            </label>
          ))
        ))}
    </div>
  );
}
export function unmet(room: Room, value: Gate) {
  const after = [...room.challenges, ...room.battles].find(
    (e) => e.id === value.after,
  );
  const missing = [];
  if (value.after && after && after.phase !== "done")
    missing.push("завершить «" + (after?.title ?? "недоступное событие") + "»");
  else if (
    value.outcome &&
    after &&
    "result" in after &&
    after.result !== value.outcome
  )
    missing.push("другой исход события «" + after.title + "»");
  if (
    value.requires &&
    !room.members.some(
      (m) => m.active && !m.dead && m.bag.items[value.requires!] > 0,
    )
  )
    missing.push(
      "получить «" +
        room.catalog.find((i) => i.id === value.requires)?.name +
        "»",
    );
  if (
    !missing.length ||
    (value.either &&
      missing.length < Number(!!value.after) + Number(!!value.requires))
  )
    return "";
  return "Нужно " + missing.join(value.either ? " или " : " и ");
}
export function Missing({ room, value }: { room: Room; value: Gate }) {
  const reason = unmet(room, value);
  return reason ? <p className="eventReason">{reason}</p> : null;
}
export function Location({
  value,
  change,
}: {
  value?: string;
  change: (s: string) => void;
}) {
  return (
    <label>
      Локация
      <input
        list="locations"
        placeholder="Вне локации"
        value={value ?? ""}
        maxLength={80}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
