import { useState } from "react";
import { MapPin, Plus, Pencil, ArrowUp, ArrowRight } from "lucide-react";
import {
  fullName,
  parentOf,
  separator,
  adjacent,
  type Room,
  type PlaceInfo,
} from "./rooms";
import { classes } from "./rules";
import { MasterNote } from "./Gates";
import { Portrait } from "./Sheet";
import "./places.css";

type Props = {
  room: Room;
  uid: string;
  send: (
    action: string,
    params: Record<string, unknown>,
    after?: () => void,
  ) => Promise<void>;
};
function Party({ room, path }: { room: Room; path: string }) {
  return (
    <div className="placeParty">
      {room.members
        .filter((m) => m.place === path)
        .map(({ character: h, active }) => (
          <div key={h.id}>
            <Portrait race={h.race} photo={h.photo} />
            <span>
              {fullName(h)}
              <small>
                {classes[h.classId].name} · {active ? "Активен" : "Неактивен"}
              </small>
            </span>
          </div>
        ))}
    </div>
  );
}
type Edit = { place?: PlaceInfo; parent: string };
function Form({
  room,
  send,
  edit,
  close,
}: Props & { edit: Edit; close: () => void }) {
  const { place: p, parent } = edit;
  const [name, set] = useState(""),
    [note, write] = useState(p?.note ?? ""),
    [description, describe] = useState(p?.description ?? ""),
    [after, requireEvent] = useState(p?.after ?? ""),
    [outcome, result] = useState(p?.outcome ?? "");
  const source = room.challenges.find((c) => c.id === after);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void send(
          "place",
          {
            op: "save",
            create: !p,
            path: p?.path ?? (parent ? parent + separator : "") + name.trim(),
            description,
            note,
            after,
            outcome,
          },
          close,
        );
      }}
    >
      <strong>
        {p?.path ?? (parent ? "Внутри · " + parent : "Новая локация")}
      </strong>
      {!p && (
        <label>
          Название локации
          <input
            required
            maxLength={80}
            pattern="[^›]+"
            value={name}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      )}
      <label>
        Описание для игроков
        <textarea
          rows={3}
          maxLength={4000}
          value={description}
          onChange={(e) => describe(e.target.value)}
        />
      </label>
      <MasterNote value={note} change={write} />
      {parent && (
        <>
          <label>
            Открыть вход после события
            <select
              value={after}
              onChange={(e) => {
                requireEvent(e.target.value);
                result("");
              }}
            >
              <option value="">Вход свободный</option>
              {[...room.challenges, ...room.battles]
                .filter((c) => c.phase !== "cancelled")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.location && c.location + " · "}
                    {c.title}
                  </option>
                ))}
            </select>
          </label>
          {source && (source.mode === "story" || source.dc != null) && (
            <label>
              Условие входа
              <select value={outcome} onChange={(e) => result(e.target.value)}>
                <option value="">Любой исход</option>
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
        </>
      )}
      <div className="row">
        <button className="primary" disabled={!p && !name.trim()}>
          Сохранить локацию
        </button>
        <button type="button" onClick={close}>
          Закрыть
        </button>
      </div>
    </form>
  );
}
export function Places(props: Props) {
  const { room, uid, send } = props,
    places = room.places ?? [];
  const [editing, edit] = useState<Edit>(),
    [who, choose] = useState("*"),
    [to, target] = useState("");
  const mine = room.members.find((m) => m.userId === uid),
    path = mine?.place ?? "",
    current = places.find((p) => p.path === path);
  if (room.role !== "master") {
    if (!places.length && !path) return null;
    const up = parentOf(path);
    const fighting = room.battles.some(
      (b) => b.phase === "active" && b.fighters.some((f) => f.user === uid),
    );
    return (
      <section className="mapPanel">
        <h2>
          <MapPin />
          {path || "Вне локации"}
        </h2>
        <p>{current?.description}</p>
        <Party room={room} path={path} />
        {fighting ? (
          <small>Переходы откроются после боя</small>
        ) : (
          mine?.active && (
            <div className="row">
              {path && (
                <button onClick={() => send("place", { op: "move", path: up })}>
                  <ArrowUp />
                  {up.split(separator).at(-1) || "Вне локации"}
                </button>
              )}
              {places
                .filter((p) => p.path !== up && adjacent(path, p.path))
                .map((p) => (
                  <button
                    key={p.path}
                    onClick={() => send("place", { op: "move", path: p.path })}
                  >
                    <ArrowRight />
                    {p.path.split(separator).at(-1)}
                  </button>
                ))}
            </div>
          )
        )}
      </section>
    );
  }
  function tree(parent: string): React.ReactNode {
    return places
      .filter((p) => parentOf(p.path) === parent)
      .map((p) => (
        <div key={p.path} className="mapNode">
          <div className="row">
            <strong>{p.path.split(separator).at(-1)}</strong>
            {!parent && (
              <button
                aria-pressed={p.active}
                onClick={() =>
                  send("place", {
                    op: "toggle",
                    path: p.path,
                    active: !p.active,
                  })
                }
              >
                {p.active ? "Активна · отключить" : "Активировать"}
              </button>
            )}
            <button
              aria-label={"Изменить локацию · " + p.path}
              onClick={() => edit({ place: p, parent })}
            >
              <Pencil />
            </button>
            <button
              aria-label={"Добавить подлокацию · " + p.path}
              onClick={() => edit({ parent: p.path })}
            >
              <Plus />
            </button>
          </div>
          {p.description && <p>{p.description}</p>}
          {p.note && <p className="privateNote">Только мастер · {p.note}</p>}
          {p.after && (
            <small>
              Вход после ·{" "}
              {[...room.challenges, ...room.battles].find(
                (c) => c.id === p.after,
              )?.title ?? "событие недоступно"}{" "}
              ·{" "}
              {p.outcome === "success"
                ? "Успех"
                : p.outcome === "failure"
                  ? "Провал"
                  : p.outcome || "Любой исход"}
            </small>
          )}
          <Party room={room} path={p.path} />
          {tree(p.path)}
        </div>
      ));
  }
  return (
    <details className="mapPanel">
      <summary>
        <MapPin /> Локации · активно{" "}
        {places.filter((p) => p.active && !parentOf(p.path)).length}
      </summary>
      {editing ? (
        <Form {...props} edit={editing} close={() => edit(undefined)} />
      ) : (
        <>
          <div className="row">
            <button onClick={() => edit({ parent: "" })}>
              <Plus />
              Новая локация
            </button>
            <small>Кнопка «+» у названия добавляет вложенную локацию</small>
          </div>
          {!!places.length && !!room.members.length && (
            <div className="travel">
              <label>
                Кого переместить
                <select value={who} onChange={(e) => choose(e.target.value)}>
                  <option value="*">Вся партия</option>
                  {room.members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {fullName(m.character)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Куда переместить
                <select value={to} onChange={(e) => target(e.target.value)}>
                  <option value="">Вне локации</option>
                  {places.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.path}
                      {!p.active && " · будет активирована"}
                    </option>
                  ))}
                </select>
              </label>
              <button
                onClick={() =>
                  send("place", { op: "move", path: to, userId: who })
                }
              >
                Переместить
              </button>
            </div>
          )}
          {room.members.some((m) => !m.place) && (
            <>
              <small>Вне локации</small>
              <Party room={room} path="" />
            </>
          )}
          {tree("")}
        </>
      )}
    </details>
  );
}
