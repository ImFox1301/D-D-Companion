import { api } from "./api";
import { useState } from "react";
import { Moon } from "lucide-react";
import { classes, mod, signed } from "./rules";
import { slotMax } from "./equipment";
import { type Room, fullName } from "./rooms";
export function Rest({
  room,
  uid,
  send,
}: {
  room: Room;
  uid: string;
  send: (action: string, params: Record<string, unknown>) => Promise<void>;
}) {
  const [op, set] = useState("");
  const eligible = room.members.filter((m) => m.active && m.hp && !m.dead);
  const busy =
    room.restBlocked ??
    [...room.battles, ...room.challenges].some(
      (c) => c.phase === "active" && !("queued" in c && c.queued),
    );
  const mine = room.members.find((m) => m.userId === uid && m.active);
  const vote = room.restVote;
  const [count, dice] = useState(0),
    [recover, recovery] = useState(false),
    [error, fail] = useState("");
  const available =
    mine && mine.hp && !mine.dead && mine.hp < mine.character.hp
      ? mine.character.level - (mine.bag.spentDice ?? 0)
      : 0;
  function cast(op: string) {
    void send("voteRest", {
      op,
      voteId: vote?.id,
      day: room.day,
      rests: room.rests,
      count,
      recover,
    });
  }
  return (
    <section>
      <h2>
        <Moon />
        День {room.day}
      </h2>
      <p>Коротких отдыхов осталось · {2 - room.rests} из 2</p>
      {vote && (
        <p>
          {vote.startedBy} предлагает короткий отдых. За {vote.agree.length} из{" "}
          {room.members.filter((m) => m.active).length} активных игроков.
        </p>
      )}
      {mine && room.rests < 2 && (
        <>
          {busy ? (
            <p>Сначала завершите событие.</p>
          ) : vote?.agree.includes(mine.character.id) ? (
            <p>Ваш голос учтён. Ждём остальных игроков.</p>
          ) : (
            <>
              {available > 0 && (
                <label>
                  Потратить костей хитов · к
                  {classes[mine.character.classId].die}{" "}
                  {signed(mod(mine.character.values[2]))}
                  <select value={count} onChange={(e) => dice(+e.target.value)}>
                    {Array.from({ length: available + 1 }, (_, i) => (
                      <option key={i} value={i}>
                        {i || "Не тратить"}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {mine.character.classId === "wizard" &&
                !mine.bag.recovered &&
                mine.bag.slots < slotMax(mine.character) && (
                  <label className="pack-check">
                    <input
                      type="checkbox"
                      checked={recover}
                      onChange={(e) => recovery(e.target.checked)}
                    />
                    Магическое восстановление
                  </label>
                )}
              <p>
                При единогласном решении сервер бросит выбранные кости и
                проведёт отдых.
              </p>
              <button
                disabled={!eligible.length}
                onClick={() => cast(vote ? "yes" : "start")}
              >
                {vote ? "За" : "Предложить короткий отдых"}
              </button>
            </>
          )}
          {vote && <button onClick={() => cast("no")}>Против</button>}
        </>
      )}
      {error && <p role="alert">{error}</p>}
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
                            <button
                              type="button"
                              onClick={async (e) => {
                                const input = e.currentTarget
                                  .previousElementSibling as HTMLInputElement;
                                try {
                                  fail("");
                                  const { roll } = await api<{ roll: number }>(
                                    "rooms",
                                    {
                                      roomId: room.id,
                                      action: "previewHitDie",
                                      heroId: h.id,
                                    },
                                  );
                                  input.value = String(roll);
                                } catch {
                                  fail(
                                    "Бросок не удался. Проверьте соединение и оставшиеся кости.",
                                  );
                                }
                              }}
                            >
                              Бросить к{classes[h.classId].die}
                            </button>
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
