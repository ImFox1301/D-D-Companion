import { SkillSheet } from "./Training";
import { proficiency, penalties } from "./equipment";
import { ItemSearch, Options, matches } from "./Catalog";
import { mod, signed } from "./rules";
import { heroAttacks } from "./equipment";
import { Spellbook } from "./Spellbook";
import { useEffect, useRef, useState } from "react";
import {
  Backpack,
  Coins,
  FlaskConical,
  Heart,
  Shield,
  Swords,
  Package,
  HandCoins,
  Hourglass,
  ArrowRight,
  Gift,
  Sparkles,
  Check,
} from "lucide-react";
import { type Room, fullName, type Member } from "./rooms";
import {
  coins,
  denominations,
  rates,
  isCoin,
  kinds,
  slotMax,
  type Item,
} from "./equipment";
import { Portrait } from "./Sheet";
import { Effect } from "./Effect";
import "./inventory.css";

type Send = (
  action: string,
  data: Record<string, unknown>,
  after?: () => void,
) => Promise<void>;
type Props = { room: Room; uid: string; send: Send };
import { Icon } from "./ItemArt";
function properties(i: Item) {
  return [
    i.source && i.kind === "weapon"
      ? [
          i.damage,
          { str: "Сила", dex: "Ловкость", best: "Сила или Ловкость" }[i.stat!],
          i.twoHanded ? "Двуручное" : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : "",
    i.source && i.kind === "armor"
      ? (i.shield ? "Щит · +" : "КД ") +
        i.ac +
        (i.shield
          ? " КД"
          : i.dex === "none"
            ? ""
            : i.dex === "limited"
              ? " + ЛОВ (до +2)"
              : " + ЛОВ")
      : "",
    i.description,
  ]
    .filter(Boolean)
    .join(" · ");
}
const itemName = (room: Room, id: string) =>
  isCoin(id) ? coins[id] : room.catalog.find((i) => i.id === id)?.name;
function useClock() {
  const [time, tick] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  return time;
}
export function Exchanges({ room, send }: Props) {
  const now = useClock();
  const [skew] = useState(() => room.serverTime - Date.now());
  return (
    <>
      {room.trades.map((t) => {
        const from = room.members.find((m) => m.character.id === t.fromHero);
        const to = room.members.find((m) => m.character.id === t.toHero);
        const left = Math.max(0, Math.ceil((t.expires - now - skew) / 1000));
        if (!left) return null;
        return (
          <section className="exchange" key={t.id} role="status">
            <div className="row">
              <Hourglass />
              <b>
                {from && to
                  ? fullName(from.character) + " → " + fullName(to.character)
                  : "Состав партии изменился"}
              </b>
              <span>
                {itemName(room, t.item)} × {t.qty}
              </span>
              <strong>{left} с</strong>
              {room.role === "master" ? (
                <>
                  <button
                    className="primary"
                    disabled={!from || !to || from.active === to.active}
                    onClick={() =>
                      send("economy", {
                        id: crypto.randomUUID(),
                        op: "accept",
                        tradeId: t.id,
                      })
                    }
                  >
                    Подтвердить
                  </button>
                  <button
                    onClick={() =>
                      send("economy", {
                        id: crypto.randomUUID(),
                        op: "decline",
                        tradeId: t.id,
                      })
                    }
                  >
                    Отклонить
                  </button>
                </>
              ) : (
                <span>Ожидаем решения мастера</span>
              )}
            </div>
            <progress value={left} max={20} />
          </section>
        );
      })}
    </>
  );
}
function Antitoxin({ until }: { until: number }) {
  const left = until - useClock();
  return left > 0 ? (
    <p className="on">
      Противоядие · преимущество против яда ещё {Math.ceil(left / 60000)} мин.
    </p>
  ) : null;
}
function Money({
  member,
  select,
  selected,
}: {
  member: Member;
  select: (id: string) => void;
  selected: string;
}) {
  const total = denominations.reduce(
    (n, c) => n + member.wallet[c] * rates[c],
    0,
  );
  return (
    <section>
      <h2>
        <Coins />
        Кошелёк
      </h2>
      <div className="money">
        {denominations.map((c) => (
          <button
            key={c}
            data-coin={c}
            title={coins[c]}
            aria-label={coins[c] + " " + member.wallet[c]}
            aria-pressed={selected === c}
            onClick={() => select(c)}
          >
            <span className={"coin " + c}>{coins[c].slice(0, 1)}</span>
            <b key={member.wallet[c]}>{member.wallet[c]}</b>
          </button>
        ))}
      </div>
      <p>В пересчёте на медные · {total.toLocaleString("ru")}</p>
    </section>
  );
}
export function Inventory(props: Props & { fixed?: Member }) {
  const { room, uid } = props;
  const master = room.role === "master";
  const [selected, select] = useState("");
  const owners = room.members.filter(
    (m) => master || m.userId === uid || !m.active,
  );
  const owner =
    props.fixed ??
    owners.find((m) => m.userId === selected) ??
    owners.find((m) => m.userId === uid) ??
    owners[0];
  if (!owner)
    return <section>Пригласите первого героя для выдачи снаряжения.</section>;
  return (
    <div className="inventory">
      {!props.fixed && (master || owners.length > 1) && (
        <label>
          {master ? "Инвентарь героя" : "Чей инвентарь показать"}
          <select
            name="inventoryOwner"
            value={owner.userId}
            onChange={(e) => select(e.target.value)}
          >
            {owners.map((m) => (
              <option key={m.userId} value={m.userId}>
                {fullName(m.character)}
                {m.active ? "" : " · Неактивен"}
              </option>
            ))}
          </select>
        </label>
      )}
      <BackpackView {...props} key={owner.character.id} owner={owner} />
    </div>
  );
}
function BackpackView({ room, uid, send, owner }: Props & { owner: Member }) {
  const nowMaster = room.role === "master",
    mine = owner.userId === uid;
  const actor = room.members.find((m) => m.userId === uid);
  const take = !mine && !nowMaster;
  const others = room.members.filter((m) => m.userId !== uid);
  const { bag, character: h } = owner;
  const [chosen, pick] = useState(""),
    [recipient, target] = useState(""),
    [feedback, report] = useState(""),
    [asset, choose] = useState("healing"),
    [filter, search] = useState("");
  const [throwAt, aim] = useState(uid);
  const [category, group] = useState("all");
  const retry = useRef({ key: "", id: "" });
  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => report(""), 4000);
    return () => clearTimeout(t);
  }, [feedback]);
  const item = room.catalog.find((i) => i.id === chosen && bag.items[i.id]);
  const qty = isCoin(chosen) ? owner.wallet[chosen] : bag.items[chosen];
  const name = itemName(room, chosen);
  const waived = !!bag.waivers?.includes(chosen);
  const effects = penalties(h, bag, room.catalog);
  const equipped = bag.equipped.includes(chosen);
  const destination = take
    ? owner
    : (others.find((m) => m.userId === recipient) ?? others[0]);
  const active = !!actor?.active;
  const valid = room.catalog.filter((i) => matches(i, filter));
  const available = room.catalog.filter(
    (i) => bag.items[i.id] && (i.kind === category || category === "all"),
  );
  const operations = useRef<HTMLDivElement>(null);
  const select = (id: string) => {
    pick(id);
    report("");
    aim(uid);
    if (nowMaster) {
      search("");
      choose(id);
    }
    if (window.matchMedia("(max-width:900px)").matches)
      requestAnimationFrame(() =>
        operations.current?.scrollIntoView({ block: "start" }),
      );
  };
  function act(op: string, b: Record<string, unknown>, note: string) {
    const data = { op, actorId: actor?.character.id, ...b };
    const key = JSON.stringify(data);
    if (retry.current.key !== key)
      retry.current = { key, id: crypto.randomUUID() };
    report("");
    void send("economy", { ...data, id: retry.current.id }, () => {
      retry.current.key = "";
      report(note);
    });
  }
  const held = isCoin(asset) ? owner.wallet[asset] : (bag.items[asset] ?? 0);

  return (
    <>
      {feedback && (
        <div className="receipt" role="status">
          <Check />
          {feedback}
        </div>
      )}
      <div className="room-grid">
        <div className="pile">
          <section>
            <div className="row identity">
              <Portrait race={h.race} photo={h.photo} />
              <div>
                <b>{fullName(h)}</b>
                <div className="summary">
                  <Effect hp={owner.hp} />
                  <Heart />
                  {owner.hp} / {h.hp}
                  <Shield />
                  КД {h.ac}
                </div>
              </div>
            </div>
            {slotMax(h) > 0 && (
              <div className="row">
                <Sparkles />
                Ячейки I · {bag.slots} / {slotMax(h)}
                {nowMaster && (
                  <button
                    disabled={bag.slots >= slotMax(h)}
                    onClick={() =>
                      act(
                        "restoreSlot",
                        { userId: owner.userId, characterId: h.id },
                        "Ячейка восстановлена",
                      )
                    }
                  >
                    Вернуть ячейку
                  </button>
                )}
                {mine && (
                  <button
                    disabled={
                      !active ||
                      effects.blocked ||
                      bag.slots === 0 ||
                      room.battles.some((b) => b.phase === "active")
                    }
                    onClick={() => act("spendSlot", {}, "Ячейка израсходована")}
                  >
                    Потратить ячейку
                  </button>
                )}
              </div>
            )}
            <p>
              Скорость {effects.speed} фт.{" "}
              {effects.blocked &&
                " · Нет владения бронёй или щитом. Магия недоступна, помеха на броски Силы и Ловкости."}
              {effects.stealth && " · Помеха на Скрытность"}
              {effects.attack && " · Помеха на атаки оружием"}
            </p>
            <SkillSheet hero={h} />
            <Spellbook
              owner={owner}
              mine={mine}
              busy={room.battles.some((b) => b.phase === "active")}
              save={(args) => act("prepare", args, "Магия подготовлена")}
            />
            {bag.antitoxinUntil && <Antitoxin until={bag.antitoxinUntil} />}
            <Loadout
              owner={owner}
              catalog={room.catalog}
              chosen={chosen}
              select={select}
            />
          </section>
          <Money member={owner} selected={chosen} select={select} />
          <section>
            <h2>
              <Backpack />
              Рюкзак
            </h2>
            <div className="filters">
              {Object.entries({ all: "Всё", ...kinds }).map(([key, title]) => (
                <button
                  key={key}
                  aria-pressed={category === key}
                  onClick={() => group(key)}
                >
                  {title}
                </button>
              ))}
            </div>
            {available.map((i) => (
              <button
                className="loot"
                key={i.id}
                data-item={i.id}
                aria-pressed={chosen === i.id}
                onClick={() => select(i.id)}
              >
                <Icon item={i} />
                <span>
                  {i.name}
                  <small>
                    {bag.equipped.includes(i.id)
                      ? "Экипировано"
                      : (i.source ?? kinds[i.kind])}
                  </small>
                </span>
                <b key={bag.items[i.id]}>× {bag.items[i.id]}</b>
              </button>
            ))}
            {!available.length && <p>В этой категории пока пусто.</p>}
          </section>
        </div>
        <div ref={operations} className="pile operations">
          {nowMaster && (
            <section>
              <h2>
                <Gift />
                Выдача и изъятие
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget),
                    op =
                      (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                        "value",
                      ) ?? "grant";
                  const n = Number(form.get("quantity"));
                  act(
                    op,
                    {
                      userId: owner.userId,
                      characterId: h.id,
                      item: asset,
                      qty: n,
                      reason: form.get("reason"),
                    },
                    (op === "grant" ? "Выдано" : "Изъято") +
                      " · " +
                      itemName(room, asset) +
                      " × " +
                      n,
                  );
                }}
              >
                <ItemSearch
                  label="Каталог"
                  query={filter}
                  search={(s) => {
                    search(s);
                    choose(room.catalog.find((i) => matches(i, s))?.id ?? "");
                  }}
                  items={valid}
                  pick={choose}
                />
                <select
                  name="asset"
                  value={asset}
                  aria-label="Предмет или монеты"
                  required
                  onChange={(e) => choose(e.target.value)}
                >
                  {!valid.length && <option value="">Не найдено</option>}
                  <optgroup label="Монеты">
                    {denominations.map((c) => (
                      <option key={c} value={c}>
                        {coins[c]}
                      </option>
                    ))}
                  </optgroup>
                  <Options items={valid} />
                </select>
                <p>{valid.filter((i) => i.id === asset).map(properties)}</p>
                <p>У героя · {held}</p>
                <label>
                  Количество
                  <input
                    name="quantity"
                    required
                    min={1}
                    max={1000000}
                    type="number"
                    defaultValue="1"
                  />
                </label>
                <label>
                  Причина (необязательно)
                  <input
                    name="reason"
                    maxLength={140}
                    placeholder="Например, награда за разведку"
                  />
                </label>
                <div className="row">
                  <button value="grant" className="primary">
                    Выдать
                  </button>
                  {held > 0 && <button value="remove">Изъять</button>}
                </div>
              </form>
              {room.packs.length > 0 && (
                <p>
                  Подключено ·{" "}
                  {room.packs.map((p) => p.name + " v" + p.version).join(", ")}
                </p>
              )}
            </section>
          )}
          {item || isCoin(chosen) ? (
            <section key={chosen}>
              <h2>
                {item ? <Icon item={item} /> : <Coins />}
                {name} × {qty}
              </h2>
              <p>
                {item
                  ? properties(item)
                  : "Перевод без размена. Кошелёк общий для всех кампаний героя."}
              </p>
              {item && ["weapon", "armor"].includes(item.kind) && (
                <>
                  <p className="gearRules">{proficiency(h, bag, item).info}</p>
                  {nowMaster && (
                    <button
                      onClick={() =>
                        act(
                          "waiver",
                          {
                            userId: owner.userId,
                            characterId: h.id,
                            item: chosen,
                            enabled: !waived,
                          },
                          waived
                            ? "Ограничения восстановлены"
                            : "Ограничения сняты",
                        )
                      }
                    >
                      {waived ? "Вернуть ограничения" : "Снять ограничения"}
                    </button>
                  )}
                </>
              )}
              {item && <p>{item.source ?? "Базовый каталог · 5e"}</p>}
              {item &&
                mine &&
                active &&
                (["weapon", "armor"].includes(item.kind) ? (
                  <>
                    <button
                      className="primary"
                      onClick={() =>
                        act(
                          equipped ? "unequip" : "equip",
                          { item: chosen },
                          equipped ? "Снаряжение снято" : "Снаряжение надето",
                        )
                      }
                    >
                      {equipped ? "Снять" : "Экипировать"}
                    </button>
                    {item.twoHanded && <p>Двуручное оружие снимает щит.</p>}
                  </>
                ) : !item.usable ? (
                  <p>Хранится в рюкзаке. Можно передать.</p>
                ) : room.battles.some((b) => b.phase === "active") ? (
                  <p>В бою применяйте вещи из карточки хода.</p>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const target = room.members.find(
                        (m) => m.userId === throwAt,
                      );
                      act(
                        "use",
                        {
                          item: chosen,
                          userId: throwAt,
                          characterId: target?.character.id,
                        },
                        (item.dice
                          ? "Запрос отправлен мастеру"
                          : throwAt === uid
                            ? "Применено"
                            : "Бросок союзнику") +
                          " · " +
                          name,
                      );
                    }}
                  >
                    {item.kind === "potion" && (
                      <label>
                        Применить к
                        <select
                          value={throwAt}
                          onChange={(e) => aim(e.target.value)}
                        >
                          {room.members
                            .filter((m) => m.active)
                            .map((m) => (
                              <option key={m.userId} value={m.userId}>
                                {m.userId === uid
                                  ? "Себе"
                                  : fullName(m.character)}
                              </option>
                            ))}
                        </select>
                      </label>
                    )}
                    {item.dice && <p>Мастер введёт сумму {item.dice}к4.</p>}
                    <button className="primary">
                      {throwAt === uid ? "Применить" : "Бросить союзнику"}
                    </button>
                  </form>
                ))}
              {!nowMaster && active && destination && qty > 0 && (
                <form
                  key={"move" + chosen}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (
                      waived &&
                      !window.confirm(
                        "Разрешение мастера не передаётся вместе с предметом. У получателя будут действовать его правила экипировки. Передать?",
                      )
                    )
                      return;
                    act(
                      "transfer",
                      {
                        resetConfirmed: waived,
                        item: chosen,
                        userId: destination.userId,
                        characterId: destination.character.id,
                        take,
                        battleRevision: room.battles.find(
                          (x) => x.phase === "active",
                        )?.revision,
                        qty: Number(
                          new FormData(e.currentTarget).get("transferQty"),
                        ),
                      },
                      destination.active
                        ? "Передано · " + name
                        : "Запрос отправлен мастеру",
                    );
                  }}
                >
                  <h3>{take ? "Забрать у неактивного героя" : "Обмен"}</h3>
                  {item?.kind === "potion" &&
                    room.battles.some((b) => b.phase === "active") && (
                      <p>Передача зелья расходует действие текущего хода.</p>
                    )}
                  {!take && (
                    <label>
                      Получатель
                      <select
                        name="recipient"
                        value={destination.userId}
                        onChange={(e) => target(e.target.value)}
                      >
                        {others.map((m) => (
                          <option key={m.userId} value={m.userId}>
                            {fullName(m.character)}
                            {m.active ? "" : " · Неактивен"}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label>
                    Количество
                    <input
                      name="transferQty"
                      type="number"
                      defaultValue={1}
                      min={1}
                      max={qty}
                      required
                    />
                  </label>
                  {!destination.active && (
                    <p>У мастера будет 20 секунд на подтверждение.</p>
                  )}
                  <button className="primary" disabled={room.trades.length > 0}>
                    {take
                      ? isCoin(chosen)
                        ? "Запросить монеты"
                        : "Запросить предмет"
                      : "Передать"}
                    <ArrowRight />
                  </button>
                </form>
              )}
            </section>
          ) : (
            !nowMaster && (
              <section>
                <h2>
                  <HandCoins />
                  Действия
                </h2>
                <p>
                  {take
                    ? "Выберите предмет или монеты, чтобы запросить их у мастера."
                    : "Выберите вещь в рюкзаке или монеты в кошельке."}
                </p>
              </section>
            )
          )}
        </div>
      </div>
    </>
  );
}
function Loadout({
  owner,
  catalog,
  chosen,
  select,
}: {
  owner: Member;
  catalog: Item[];
  chosen: string;
  select: (id: string) => void;
}) {
  const { bag, character: h } = owner;
  const worn = catalog.filter((i) => bag.equipped.includes(i.id));
  const weapon = worn.find((i) => i.kind === "weapon"),
    armor = worn.find((i) => i.kind === "armor" && !i.shield),
    shield = worn.find((i) => i.shield);
  const attack = heroAttacks(h, bag, catalog)[0];
  const dex = mod(h.values[1]);
  const applied =
    armor?.dex === "none"
      ? 0
      : armor?.dex === "limited"
        ? Math.min(2, dex)
        : dex;
  const slots = [
    {
      title: "Оружие",
      item: weapon,
      glyph: Swords,
      empty: "Без оружия",
      effect:
        "к20" +
        signed(attack.bonus) +
        " к попаданию · " +
        attack.formula +
        " урона" +
        (weapon?.twoHanded ? " · Двуручное" : ""),
    },
    {
      title: "Доспех",
      item: armor,
      glyph: Shield,
      empty: "Без доспеха",
      effect:
        armor?.dex === "none"
          ? armor.ac + " КД · Ловкость не учитывается"
          : (armor?.ac ?? 10) +
            " КД · Ловкость " +
            signed(applied) +
            " = " +
            (h.ac - (shield?.ac ?? 0)) +
            " КД",
    },
    {
      title: "Щит",
      item: shield,
      glyph: Shield,
      empty: weapon?.twoHanded ? "Руки заняты" : "Свободная рука",
      effect: shield
        ? "+" + shield.ac + " КД"
        : weapon?.twoHanded
          ? "Двуручное оружие"
          : "Щит не надет",
    },
  ];
  return (
    <div className="loadout">
      <div className="gearTitle">
        <h3>Экипировка</h3>
        <span>
          <Shield /> КД {h.ac}
        </span>
      </div>
      {slots.map(({ title, item, glyph: Glyph, empty, effect }) => (
        <button
          type="button"
          className="gearSlot"
          key={title}
          aria-pressed={!!item && item.id === chosen}
          disabled={!item}
          onClick={() => item && select(item.id)}
        >
          {item ? (
            <Icon item={item} />
          ) : (
            <span className="itemIcon">
              <Glyph />
            </span>
          )}
          <span>
            <small>{title}</small>
            <b>{item?.name ?? empty}</b>
            <span>{effect}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
