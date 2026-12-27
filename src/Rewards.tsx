import { useState } from "react";
import { Pencil, Trash2, Plus, Check } from "lucide-react";
import { ItemSelect } from "./Catalog";
import type { Tier } from "./checks";
import type { Item } from "./equipment";
export function Rewards({
  items,
  catalog,
  change,
  thresholds = false,
}: {
  items: Tier[];
  catalog: Item[];
  change: (items: Tier[]) => void;
  thresholds?: boolean;
}) {
  const [edit, open] = useState(-1);
  const rows = items.map((t, i) => ({ t, i }));
  if (thresholds) rows.sort((a, b) => b.t.threshold - a.t.threshold);
  return (
    <div className="rewards">
      {rows.map(({ t, i }) => {
        const name =
          catalog.find((x) => x.id === t.item)?.name ?? "Предмет недоступен";
        const set = (v: Partial<Tier>) =>
          change(items.map((x, j) => (j === i ? { ...x, ...v } : x)));
        const valid =
          t.qty >= 1 &&
          t.qty <= 999 &&
          Number.isInteger(t.qty) &&
          (!thresholds ||
            (t.threshold >= 1 &&
              t.threshold <= 20 &&
              Number.isInteger(t.threshold)));
        return (
          <div key={i} className="rewardRow">
            {edit === i ? (
              <div className="rewardEditor">
                <ItemSelect
                  name="reward"
                  catalog={catalog}
                  value={t.item}
                  onChange={(item) => set({ item })}
                />
                <div className="row">
                  <label>
                    Количество
                    <input
                      required
                      type="number"
                      min={1}
                      max={999}
                      value={t.qty || ""}
                      onChange={(e) => set({ qty: Number(e.target.value) })}
                    />
                  </label>
                  {thresholds && (
                    <label>
                      Порог нахождения
                      <input
                        required
                        type="number"
                        min={1}
                        max={20}
                        value={t.threshold || ""}
                        onChange={(e) =>
                          set({ threshold: Number(e.target.value) })
                        }
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    disabled={!valid}
                    onClick={() => open(-1)}
                  >
                    <Check />
                    Готово
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span>
                  {name} × {t.qty}
                </span>
                {thresholds && <strong>≥ {t.threshold}</strong>}
                <button
                  type="button"
                  disabled={edit !== -1}
                  aria-label={"Изменить · " + name}
                  onClick={() => open(i)}
                >
                  <Pencil />
                </button>
              </>
            )}
            <button
              type="button"
              aria-label={"Удалить · " + name}
              onClick={() => {
                change(items.filter((_, j) => i !== j));
                if (edit >= i) open(edit === i ? -1 : edit - 1);
              }}
            >
              <Trash2 />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        disabled={edit !== -1 || items.length >= (thresholds ? 40 : 20)}
        onClick={() => {
          open(items.length);
          change([
            ...items,
            { threshold: thresholds ? 10 : 0, item: "rope", qty: 1 },
          ]);
        }}
      >
        <Plus />
        Добавить предмет
      </button>
    </div>
  );
}
