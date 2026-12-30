import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Dices,
  Download,
  RotateCcw,
  Undo2,
  X,
  Save,
  Sparkles,
} from "lucide-react";
import { classes, type Character, type Profile } from "./rules";
import { api } from "./api";
import {
  defaults,
  fitLook,
  lookCode,
  outfit,
  shuffled,
  settings,
  skin,
  locks,
  cloaks,
  eyes,
  paths,
  jobs,
  lineages,
  ancestry,
  embedStyle,
  readStyle,
  bodySettings,
  physiqueOf,
  type Look,
} from "./portraitStyle";
import { paint } from "./pixelPortrait";
import { paintHero, renderAvatar } from "./mannequin";
import { PhysiqueControls } from "./GearPreview";
import "./portraitStudio.css";

const panels = ["Образ", "Тело", "Лицо", "Волосы", "Наряд", "Фон"];
export function Sprite({
  look,
  full = !!look.frame,
}: {
  look: Look;
  full?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    if (full) paintHero(ctx, look);
    else paint(ctx, look);
  }, [look, full]);
  const size = full ? 112 : 64;
  return <canvas ref={ref} width={size} height={size} aria-hidden="true" />;
}
function Group({
  label,
  children,
  value,
}: {
  label: string;
  children: ReactNode;
  value?: string;
}) {
  return (
    <div className="pxGroup" role="group" aria-label={label}>
      <div className="pxLabel">
        {label}
        <span>{value}</span>
      </div>
      {children}
    </div>
  );
}
type StudioProps = {
  startBody?: boolean;
  hero?: Character;
  preset?: Look;
  update?: (p: Profile) => void;
  close?: () => void;
};
export function PortraitStudio({
  hero,
  preset,
  update,
  close,
  startBody,
}: StudioProps) {
  const [original, remember] = useState<Look>(() =>
    preset
      ? hero
        ? fitLook(preset, hero)
        : preset
      : defaults(hero ?? { race: "elf", classId: "wizard" }),
  );
  const [stack, setStack] = useState<Look[]>([original]);
  const look = stack[stack.length - 1];
  const [tab, go] = useState(startBody ? panels.indexOf("Тело") : 0);
  const physique = physiqueOf(look);
  const panel = panels[tab];
  const bodyOnly = startBody && panel === "Тело";
  const [busy, wait] = useState(false);
  const [loading, load] = useState(!!hero?.photo && !preset);
  const [error, warn] = useState("");
  const [uploaded, photo] = useState(!!preset && !!hero?.photo);
  const modal = useRef<HTMLDialogElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!hero?.photo || preset) return;
    const c = new AbortController();
    fetch("/api/portrait/" + hero.photo, {
      signal: c.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const style = readStyle(new Uint8Array(await r.arrayBuffer()), hero);
        if (c.signal.aborted) return;
        if (style) {
          remember(style);
          setStack([style]);
        } else photo(true);
      })
      .catch(() => {
        if (!c.signal.aborted) {
          photo(true);
          warn("Не удалось загрузить прежний портрет.");
        }
      })
      .finally(() => {
        if (!c.signal.aborted) load(false);
      });
    return () => c.abort();
  }, [hero?.id, hero?.photo]);
  useEffect(() => {
    if (!hero) return;
    const d = modal.current!;
    d.showModal();
    return () => d.close();
  }, []);
  function change(next: Partial<Look>) {
    setStack((old) => [...old.slice(-29), { ...old[old.length - 1], ...next }]);
  }
  function select(k: keyof Look, v: number) {
    if (k !== "style" && look[k] === v) return;
    if (k === "race") {
      const base = defaults({ race: ancestry[v], classId: jobs[look.job] });
      change({
        race: v,
        hair: base.hair,
        beard: look.sex ? 0 : base.beard,
        skin: base.skin,
        locks: base.locks,
        mark: base.mark,
        mood: base.mood,
      });
    } else if (k === "job") {
      change({ ...outfit(v, 0), weapon: 1 });
    } else if (k === "style") {
      change(outfit(look.job, v));
    } else change({ [k]: v });
  }
  function choices(
    k: keyof Look,
    title: string,
    names: readonly string[],
    art = false,
    cols = names.length,
  ) {
    return (
      <Group label={title}>
        <div
          className={"pxChoices pxOpt-" + k + (art ? " pxTiles" : "")}
          style={{ gridTemplateColumns: "repeat(" + cols + ", minmax(0,1fr))" }}
        >
          {names.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              aria-pressed={look[k] === i}
              onClick={() => select(k, i)}
            >
              {art && (
                <Sprite
                  full={false}
                  look={{
                    ...look,
                    [k]: i,
                    ...(k === "style" ? outfit(look.job, i) : {}),
                    ...(k === "hair" ? { head: 0, weapon: 0 } : {}),
                  }}
                />
              )}
              <span>{name}</span>
            </button>
          ))}
        </div>
      </Group>
    );
  }
  function palette(
    k: "locks" | "skin" | "eyes" | "cloak",
    title: string,
    group: string[][],
    prefix = title,
  ) {
    return (
      <Group label={title} value={group[look[k]][0]}>
        <div className="pxColors">
          {group.map(([name, ...colors], i) => (
            <button
              key={name}
              type="button"
              aria-label={prefix + ": " + name}
              title={name}
              aria-pressed={look[k] === i}
              onClick={() => change({ [k]: i })}
            >
              <span
                style={{
                  background:
                    "linear-gradient(135deg,#" +
                    colors.at(-1) +
                    " 0 23%,#" +
                    colors.at(-2) +
                    " 24% 76%,#" +
                    colors[0] +
                    " 77%)",
                }}
              >
                {look[k] === i && <Check />}
              </span>
            </button>
          ))}
        </div>
      </Group>
    );
  }
  function step(k: "beard" | "mark", title: string) {
    const n = settings[k];
    const move = (d: number) => select(k, (look[k] + n.length + d) % n.length);
    return (
      <Group label={title}>
        <div className="pxStep">
          <button
            type="button"
            aria-label={title + ": назад"}
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <span>{n[look[k]]}</span>
          <button
            type="button"
            aria-label={title + ": вперёд"}
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </Group>
    );
  }
  function download() {
    const a = document.createElement("a");
    a.href = renderAvatar(look, 1024).toDataURL();
    a.download =
      "MyDungeon-" +
      lineages[look.race] +
      "-" +
      classes[jobs[look.job]].name +
      ".png";
    a.click();
  }
  async function save() {
    if (!hero || !update || !close || busy || loading) return;
    if (
      !bodyOnly &&
      uploaded &&
      !window.confirm("Заменить текущую аватарку героя новым портретом?")
    )
      return;
    wait(true);
    warn("");
    try {
      const change = bodyOnly
        ? { op: "physique", physique }
        : {
            op: "photo",
            physique,
            photo: embedStyle(
              renderAvatar(look).toDataURL("image/jpeg", 0.93).split(",")[1],
              look,
            ),
          };
      const profile = await api("character", { id: hero.id, ...change });
      update(profile);
      close();
    } catch (e) {
      warn(
        e instanceof TypeError
          ? "Нет связи с сервером. Повторите сохранение."
          : (e as Error).message,
      );
      wait(false);
    }
  }
  const job = classes[jobs[look.job]].name;
  const content = (
    <div className="pxStudio">
      <div className="pxTop">
        {!hero && (
          <a href="#home" aria-label="К игре">
            <ArrowLeft />
          </a>
        )}
        <div>
          <small>MYDUNGEON</small>
          <h1>Мастерская персонажа</h1>
        </div>
        {hero ? (
          <button
            type="button"
            aria-label="Закрыть"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        ) : (
          <img src="/icon.svg" alt="" />
        )}
      </div>
      <div className="pxWorkspace">
        <div className="pxShowcase">
          <div
            className={
              "pxPair" +
              (["Лицо", "Волосы"].includes(panel) ? " pxCloseUp" : "")
            }
            role="group"
            aria-label="Выберите кадр для аватарки"
          >
            {[1, 0].map((frame) => (
              <button
                key={frame}
                type="button"
                className="pxCrop"
                aria-label={"Аватарка: " + settings.frame[frame]}
                aria-pressed={look.frame === frame}
                disabled={loading || busy}
                onClick={() => select("frame", frame)}
              >
                <span
                  className="pxFrame"
                  role="img"
                  aria-label={
                    settings.frame[frame] +
                    ": " +
                    lineages[look.race] +
                    ", " +
                    job
                  }
                >
                  <Sprite look={look} full={!!frame} />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span className="pxCaption">
                  {look.frame === frame && <Check size={14} />}
                  {settings.frame[frame]}
                </span>
              </button>
            ))}
          </div>
          <div className="pxTitle">
            <b>
              {hero
                ? hero.firstName + " " + hero.lastName
                : lineages[look.race] + " · " + job}
            </b>
            <span>
              {hero
                ? lineages[look.race] + " · " + job
                : paths[look.job][look.style]}
            </span>
          </div>
          <div className="pxQuick">
            <button
              type="button"
              aria-label="Отменить изменение"
              title="Шаг назад"
              disabled={stack.length < 2 || busy || loading}
              onClick={() => setStack((s) => s.slice(0, -1))}
            >
              <Undo2 />
            </button>
            <button
              type="button"
              aria-label="Случайный образ"
              disabled={busy || loading}
              onClick={() => change(shuffled(look, !hero))}
            >
              <Dices />
              Случайный образ
            </button>
            <button
              type="button"
              aria-label="Сбросить"
              title="К исходному образу"
              disabled={stack.length < 2 || busy || loading}
              onClick={() => change(original)}
            >
              <RotateCcw />
            </button>
          </div>
        </div>
        <div className="pxRight">
          <div className="pxTabs">
            {panels.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={i === tab}
                onClick={() => {
                  go(i);
                  if (pane.current) pane.current.scrollTop = 0;
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="pxScroll" ref={pane}>
            <fieldset disabled={busy || loading}>
              {panel === "Образ" && (
                <>
                  {!hero && (
                    <>
                      {choices("race", "Раса", lineages)}
                      {choices(
                        "job",
                        "Класс",
                        jobs.map((j) => classes[j].name),
                      )}
                    </>
                  )}
                  {choices("style", "Стиль класса", paths[look.job], true)}
                  {hero && (
                    <>
                      <p className="pxNote">
                        <Sparkles />
                        Раса и класс взяты из листа героя. После сохранения эту
                        аватарку увидят все участники партии.
                      </p>
                      {palette("cloak", "Цвет одежды", cloaks)}
                    </>
                  )}
                </>
              )}
              {panel === "Тело" && (
                <>
                  <PhysiqueControls
                    character
                    value={physique}
                    change={(p) => change(bodySettings(p))}
                  />
                  {choices("build", "Телосложение", settings.build)}
                  <p className="pxNote">
                    <Sparkles />
                    {bodyOnly
                      ? "Изменятся только пол и комплекция. Аватарка останется прежней."
                      : "Нажмите на изображение, чтобы выбрать аватарку. Надетые вещи видны во вкладке «Экипировка» в листе героя."}
                  </p>
                </>
              )}
              {panel === "Лицо" && (
                <>
                  {palette("skin", "Тон кожи", skin)}
                  {palette("eyes", "Цвет глаз", eyes)}
                  {choices("mood", "Выражение лица", settings.mood)}
                  {step("mark", "Особые приметы")}
                </>
              )}
              {panel === "Волосы" && (
                <>
                  {look.head >= 2 && (
                    <div className="pxChoices">
                      <button type="button" onClick={() => select("head", 0)}>
                        Снять головной убор
                      </button>
                    </div>
                  )}
                  {choices("hair", "Причёска", settings.hair, true, 3)}
                  {palette("locks", "Цвет волос", locks, "Волосы")}
                  {step("beard", "Борода")}
                </>
              )}
              {panel === "Наряд" && (
                <>
                  {choices("head", "Головной убор", settings.head, true)}
                  {palette("cloak", "Цвет одежды", cloaks)}
                  {choices("weapon", "Оружие класса", ["Скрыть", "Показать"])}
                </>
              )}
              {panel === "Фон" &&
                choices("sky", "Пейзаж", settings.sky, true, 3)}
            </fieldset>
            {loading && <p role="status">Загружаем портрет…</p>}
          </div>
          {error && <div role="alert">{error}</div>}
          <div className="pxBottom">
            {!bodyOnly && (
              <button
                type="button"
                className="pxIcon"
                disabled={busy || loading}
                aria-label="Скачать PNG"
                title="Скачать PNG"
                onClick={download}
              >
                <Download />
              </button>
            )}
            {!hero ? (
              <button
                type="button"
                className="pxPrimary"
                onClick={() => {
                  const code = lookCode(look);
                  history.replaceState(null, "", "#atelier=" + code);
                  location.hash = "avatar=" + code;
                }}
              >
                <Save />
                Сделать аватаркой
              </button>
            ) : (
              <button
                type="button"
                className="pxPrimary"
                disabled={busy || loading}
                onClick={save}
              >
                <Save />
                {busy
                  ? "Сохраняем…"
                  : bodyOnly
                    ? "Сохранить комплекцию"
                    : look.frame
                      ? "Сохранить образ"
                      : "Сохранить портрет"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
  return hero ? (
    createPortal(
      <dialog
        className="pxModal"
        ref={modal}
        aria-label="Мастерская персонажа"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) close?.();
        }}
      >
        {content}
      </dialog>,
      document.body,
    )
  ) : (
    <div className="pxPage">{content}</div>
  );
}
