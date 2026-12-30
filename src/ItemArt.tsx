import { useState, useRef, useLayoutEffect } from "react";
import { paintItem } from "./itemSprites";
import { base } from "./equipment";
import {
  FlaskConical,
  Shirt,
  Swords,
  Shield,
  Package,
  Gem,
  Axe,
  Crown,
  KeyRound,
  Scroll,
  Flame,
  Feather,
  Shell,
  Skull,
  BookOpen,
  WandSparkles,
} from "lucide-react";
import type { Item } from "./equipment";
const symbols = {
  weapon: Swords,
  armor: Shield,
  potion: FlaskConical,
  supply: Package,
  gem: Gem,
  axe: Axe,
  crown: Crown,
  key: KeyRound,
  scroll: Scroll,
  fire: Flame,
  feather: Feather,
  shell: Shell,
  skull: Skull,
  book: BookOpen,
  wand: WandSparkles,
};
type Art = {
  id?: string;
  kind: Item["kind"] | "monster";
  icon?: string;
  shield?: boolean;
};
const builtIn = new Set(base.map((i) => i.id));
const examples = {
  weapon: "longsword",
  armor: "plate",
  supply: "explorer",
  potion: "healing",
};
function ItemSprite({ id }: { id: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.clearRect(0, 0, 24, 24);
    ctx.save();
    paintItem(ctx, id);
    ctx.restore();
  }, [id]);
  return (
    <canvas
      aria-hidden="true"
      ref={canvas}
      width={24}
      height={24}
      data-sprite={id}
    />
  );
}
export function Icon({ item }: { item: Art }) {
  const Symbol =
    symbols[item.icon as keyof typeof symbols] ??
    (item.kind === "monster"
      ? Skull
      : item.kind === "armor" && !item.shield
        ? Shirt
        : symbols[item.kind]);
  return (
    <span className={"itemIcon " + item.kind}>
      {item.icon?.startsWith("data:image/") ? (
        <img src={item.icon} alt="" />
      ) : !item.icon && item.kind !== "monster" ? (
        <ItemSprite
          id={
            item.id && builtIn.has(item.id)
              ? item.id
              : item.shield
                ? "shield"
                : examples[item.kind]
          }
        />
      ) : (
        <Symbol />
      )}
    </span>
  );
}
export function ArtPicker({
  item,
  change,
}: {
  item: Art;
  change: (patch: Partial<Item>) => void;
}) {
  const [error, fail] = useState("");
  return (
    <details className="art">
      <summary>
        <Icon item={item} /> Иконка{" "}
        {item.kind === "monster" ? "монстра" : "предмета"}
      </summary>
      <div className="filters">
        {Object.entries(symbols).map(([id, S], i) => (
          <button
            type="button"
            aria-label={"Иконка " + (i + 1)}
            aria-pressed={id === (item.icon || item.kind)}
            key={id}
            onClick={() => change({ icon: id })}
          >
            <S />
          </button>
        ))}
      </div>
      <label>
        Загрузить PNG, JPEG или WebP
        <input
          type="file"
          accept="image/png,image/webp,image/jpeg"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            fail("");
            try {
              if (
                !["image/png", "image/jpeg", "image/webp"].includes(
                  file.type,
                ) ||
                file.size > 5242880
              )
                throw Error();
              const img = new Image(),
                url = URL.createObjectURL(file);
              try {
                img.src = url;
                await img.decode();
              } finally {
                URL.revokeObjectURL(url);
              }
              const canvas = document.createElement("canvas");
              canvas.width = canvas.height = 96;
              const ratio = 96 / Math.max(img.width, img.height);
              canvas
                .getContext("2d")!
                .drawImage(
                  img,
                  (96 - img.width * ratio) / 2,
                  (96 - img.height * ratio) / 2,
                  img.width * ratio,
                  img.height * ratio,
                );
              change({ icon: canvas.toDataURL("image/webp", 0.85) });
            } catch {
              fail("Выберите изображение до 5 МБ");
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
