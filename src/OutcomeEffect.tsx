import { useState, useEffect, useRef } from "react";
import { Trophy, Skull, Hourglass } from "lucide-react";
import type { Room } from "./rooms";
import type { Battle } from "./battle";
import "./outcome.css";
type Flash = {
  label: string;
  detail: string;
  passed?: boolean;
  total?: number;
  key: number;
};
export function outcomeName(result: Battle["resolution"]) {
  return result === "victory"
    ? "Победа"
    : result === "defeat"
      ? "Поражение"
      : "Бой завершён";
}
export function useOutcomes(uid: string) {
  const [flash, set] = useState<Flash>();
  const last = useRef<Battle | undefined>(undefined),
    sequence = useRef(0);
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => set(undefined), 3200);
    return () => clearTimeout(t);
  }, [flash]);
  function snapshot(room: Room) {
    const previous = last.current;
    const live = room.battles.find((b) => b.phase === "active");
    last.current = live;
    const finished =
      previous &&
      room.battles.find((b) => b.id === previous.id && b.phase === "done");

    if (
      previous?.resolution &&
      !finished &&
      (!live?.resolution || previous.id !== live.id)
    )
      set(undefined);
    const b = finished ?? live;
    if (
      b?.resolution &&
      (b.id !== previous?.id || b.resolution !== previous.resolution)
    ) {
      set({
        key: ++sequence.current,
        label: outcomeName(b.resolution),
        detail: b.title,
        passed: b.resolution === "victory",
      });
    }
  }
  function rolled(room: Room, action: string, params: Record<string, unknown>) {
    if (action === "check" && params.op === "rollSelf") {
      const c = room.challenges.find((x) => x.id === params.id);
      const p = c?.participants.find(
        (x) => x.userId === uid && x.id === params.heroId,
      );
      if (c && p?.total !== undefined)
        set({
          key: ++sequence.current,
          label:
            p.passed === undefined
              ? "Результат броска"
              : p.passed
                ? "Проверка пройдена"
                : "Проверка провалена",
          passed: p.passed,
          total: p.total,
          detail: c.title,
        });
    }
    if (action === "battle" && (params.digital || params.op === "resolve")) {
      const b = room.battles.find((x) => x.id === params.id);
      if (b?.rollFeedback && !b.resolution)
        set({ key: ++sequence.current, ...b.rollFeedback, detail: b.title });
    }
  }
  const Icon = flash?.passed ? Trophy : Skull;
  const effect = flash && (
    <div className="outcomeStage" role="status" key={flash.key}>
      <div
        className={
          "outcomeFlash " +
          (flash.passed === undefined
            ? "neutral"
            : flash.passed
              ? "won"
              : "lost")
        }
      >
        <div className="crest">
          {flash.total !== undefined ? (
            <span>{flash.total}</span>
          ) : (
            <Icon size={44} />
          )}
        </div>
        <strong>{flash.label}</strong>
        <small>{flash.detail}</small>
      </div>
    </div>
  );
  return { snapshot, rolled, effect };
}

export function BattleClock({
  battle,
  serverTime,
}: {
  battle: Battle;
  serverTime: number;
}) {
  const deadline = battle.endsAt!;
  const [left, tick] = useState(() => Math.max(0, deadline - serverTime));
  useEffect(() => {
    const offset = Date.now() - serverTime;
    const refresh = () => tick(Math.max(0, deadline - Date.now() + offset));
    refresh();
    const interval = setInterval(refresh, 250);
    return () => clearInterval(interval);
  }, [deadline, serverTime]);
  return (
    <div
      className={
        "battleClock " + (battle.resolution === "victory" ? "won" : "lost")
      }
    >
      <strong>{outcomeName(battle.resolution)}</strong>
      <span>
        <Hourglass size={16} />
        {left
          ? "До завершения · " + Math.ceil(left / 1000) + " с"
          : "Завершаем бой…"}
      </span>
      <progress value={left} max={30000} />
    </div>
  );
}
