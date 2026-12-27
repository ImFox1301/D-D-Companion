import { useState } from "react";
import { kinds, type Item } from "./equipment";
type Option = {
  id: string;
  name: string;
  kind: Item["kind"] | "monster";
  source?: string;
};
const norm = (s: string) => s.toLowerCase().replaceAll("ё", "е").trim();
export function matches(i: Option, q: string) {
  return norm(i.name + " " + (i.source ?? "")).includes(norm(q));
}
export function Options({ items }: { items: Option[] }) {
  return Object.entries({ ...kinds, monster: "Монстры" }).map(([k, label]) => {
    const entries = items
      .filter((i) => i.kind === k)
      .sort((a, b) => a.name.localeCompare(b.name, "ru", { numeric: true }));
    return entries.length ? (
      <optgroup key={k} label={label}>
        {entries.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
            {i.source ? " · " + i.source : ""}
          </option>
        ))}
      </optgroup>
    ) : null;
  });
}
export function ItemSelect({
  catalog,
  value,
  onChange,
  label = "Предмет",
  name,
  optional = false,
}: {
  catalog: Item[];
  value?: string;
  onChange: (id: string) => void;
  label?: string;
  name?: string;
  optional?: boolean;
}) {
  const [query, search] = useState("");
  const found = catalog.filter((i) => matches(i, query));
  const selected = catalog.find((i) => i.id === value);
  return (
    <div className="catalogPicker">
      <label>
        {label}
        <input
          type="search"
          aria-label={"Поиск · " + label}
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Поиск по названию"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (found.length === 1) {
                onChange(found[0].id);
                search("");
              }
            }
          }}
        />
      </label>
      <select
        name={name}
        aria-label={label}
        required={!optional}
        value={value ?? ""}
        onChange={(e) => {
          onChange(e.target.value);
          search("");
        }}
      >
        {optional && <option value="">Не требуется</option>}
        {selected && !found.includes(selected) && (
          <option value={value}>{selected.name} · выбрано</option>
        )}
        <Options items={found} />
      </select>
      {query && (
        <small>
          {found.length ? "Найдено · " + found.length : "Совпадений нет"}
        </small>
      )}
    </div>
  );
}
