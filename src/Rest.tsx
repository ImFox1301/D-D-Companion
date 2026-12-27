import { useState } from "react";
import { Moon } from "lucide-react";
import { classes, mod, signed } from "./rules";
import { slotMax } from "./equipment";
import { type Room, fullName } from "./rooms";
export function Rest({
  room,
  send,
}: {
  room: Room;
  send: (action: string, params: Record<string, unknown>) => Promise<void>;
}) {
  const [op, set] = useState("");
  const eligible = room.members.filter((m) => m.active && m.hp && !m.dead);
  const busy = [...room.battles, ...room.challenges].some(
    (c) => c.phase === "active" && !("queued" in c && c.queued),
  );
  return (
    <section>
      <h2>
        <Moon />
        День {room.day}
      </h2>
      <p>Коротких отдыхов осталось · {2 - room.rests} из 2</p>
      {room.role === "master" &&
        (busy ? (
          <p>Сначала завершите событие.</p>
        ) : !op ? (
          <div className="row">
            <button
              disabled={room.rests >= 2 || !eligible.length}
              onClick={() => set("short")}
            >
              Короткий отдых
            </button>
            <button disabled={!eligible.length} onClick={() => set("long")}>
              Длительный отдых
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              void send("rest", {
                day: room.day,
                rests: room.rests,
                op,
                heroes: Object.fromEntries(
                  eligible.map(({ character: h }) => [
                    h.id,
                    {
                      rolls: data.getAll(h.id).filter(Boolean).map(Number),
                      recover: data.has("recover" + h.id),
                    },
                  ]),
                ),
              });
            }}
          >
            {op === "long" ? (
              <p>
                После 8 часов отдыха начнётся день {room.day + 1}. Активные
                герои в сознании восстановят здоровье, ячейки и половину костей
                хитов (минимум одну).
              </p>
            ) : (
              <>
                <p>
                  Не менее часа. Введите только потраченные кости хитов без
                  бонуса.
                </p>
                {eligible.map(({ character: h, bag, hp }) => (
                  <div key={h.id}>
                    <b>
                      {fullName(h)} · {hp}/{h.hp} ОЗ
                    </b>
                    <p>Костей хитов · {h.level - (bag.spentDice ?? 0)}</p>
                    {hp < h.hp &&
                      Array.from(
                        { length: h.level - (bag.spentDice ?? 0) },
                        (_, i) => (
                          <label key={i}>
                            к{classes[h.classId].die} · Телосложение{" "}
                            {signed(mod(h.values[2]))}
                            <input
                              name={h.id}
                              type="number"
                              placeholder="Не тратить"
                              min={1}
                              max={classes[h.classId].die}
                            />
                          </label>
                        ),
                      )}
                    {h.classId === "wizard" &&
                      !bag.recovered &&
                      bag.slots < slotMax(h) && (
                        <label className="pack-check">
                          <input type="checkbox" name={"recover" + h.id} />
                          Магическое восстановление
                        </label>
                      )}
                  </div>
                ))}
              </>
            )}
            <div className="row">
              <button className="primary">Подтвердить отдых</button>
              <button type="button" onClick={() => set("")}>
                Назад
              </button>
            </div>
          </form>
        ))}
    </section>
  );
}
