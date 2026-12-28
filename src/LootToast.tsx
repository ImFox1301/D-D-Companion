import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import type { Room } from "./rooms";
export function LootToast({ room, uid }: { room: Room; uid: string }) {
  const [title, heading] = useState("");
  const [items, set] = useState<string[]>([]);
  useEffect(() => {
    const hero = room.members.find((m) => m.userId === uid)?.character.id;
    if (!hero) return;
    const gained: string[] = [];
    for (const e of [...room.events].reverse()) {
      const n = e.notice,
        k = "notice-" + hero + "-" + e.id;
      if (n?.hero === hero && !localStorage.getItem(k)) {
        gained.push(
          n.op === "inherit"
            ? "Вещи от " + n.from + " · " + n.label
            : (n.op === "grant" ? "Мастер выдал" : "Мастер изъял") +
                " · " +
                n.label +
                " × " +
                n.qty +
                (n.reason ? " — " + n.reason : ""),
        );
        localStorage.setItem(k, "1");
      }
    }
    const updates = gained.length;
    for (const c of room.challenges) {
      if (c.phase === "cancelled") continue;
      for (const attempt of [
        ...(c.attempts ?? []),
        ...(c.phase === "done" ? [c] : []),
      ]) {
        const key = "loot-" + hero + "-" + (attempt.token ?? c.id);
        if (localStorage.getItem(key)) continue;
        const awards = attempt.awards.filter((a) => a.heroId === hero);
        if (awards.length) {
          const reason = attempt.participants.find((p) => p.id === hero)?.story;
          const items = awards.map(
            (a) =>
              (room.catalog.find((i) => i.id === a.item)?.name ?? a.item) +
              " × " +
              a.qty,
          );
          gained.push(items.join(", ") + (reason ? " — " + reason : ""));
          localStorage.setItem(key, "1");
        }
      }
    }
    if (gained.length) {
      heading(
        updates === gained.length ? "Инвентарь изменён" : "Получена добыча",
      );
      set(gained);
    }
  }, [room, uid]);
  useEffect(() => {
    if (items.length) {
      const timer = setTimeout(() => set([]), 8000);
      return () => clearTimeout(timer);
    }
  }, [items]);
  return items.length ? (
    <aside role="status" className="lootToast">
      <strong>
        <Gift /> {title}
      </strong>
      <p>{items.join(" · ")}</p>
      <button onClick={() => set([])}>Закрыть</button>
    </aside>
  ) : null;
}
