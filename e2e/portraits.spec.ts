import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";

const button = (root: Page | Locator, name: string) =>
  root.getByRole("button", { name, exact: true });

async function startHero(page: Page, fromStudio = false) {
  if (!fromStudio) await page.goto("/");
  await button(page, "Регистрация").click();
  await page.locator('[name="firstName"]').fill("Павел");
  await page.locator('[name="lastName"]').fill("Иванов");
  await page.locator('[name="gender"]').selectOption("male");
  await page.locator('[name="login"]').fill(`art${randomUUID().slice(0, 8)}`);
  await page.locator('[name="password"]').fill("E2e-Player-2026");
  await page.locator('[name="confirm"]').fill("E2e-Player-2026");
  await button(page, "Зарегистрироваться").click();
  await button(page, "Создать персонажа").click();
  await page.locator('[name="firstName"]').fill("Лира");
  await page.locator('[name="lastName"]').fill("Лунная");
}

async function showKits(page: Page) {
  await button(page, "Далее").click();
  await expect(page.getByTestId("rerolls")).toBeVisible();
  await button(page, "Далее").click();
  await expect(page.locator(".wizard .gearFigure canvas")).toBeVisible();
}

async function backToIdentity(page: Page) {
  await button(page, "Назад").click();
  await button(page, "Назад").click();
  await expect(page.locator('.wizard [name="firstName"]')).toBeVisible();
}

async function noKitSelector(root: Page | Locator) {
  await expect(
    root.getByRole("button", { name: /^(Набор|Комплект)( [12])?$/ }),
  ).toHaveCount(0);
}

async function openGear(page: Page) {
  const tab = button(page, "Экипировка");
  await expect(tab).toBeVisible();
  if ((await tab.getAttribute("aria-pressed")) !== "true") await tab.click();
  await expect(tab).toHaveAttribute("aria-pressed", "true");
  await noKitSelector(page);
}

async function createHero(
  page: Page,
  fromStudio = false,
  secondKit = false,
  customFit = false,
) {
  await startHero(page, fromStudio);
  if (customFit) await button(page, "Женский").click();
  await showKits(page);
  if (customFit) {
    await expect(button(page, "Женский")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await button(page, "Грязные фантазии").click();
  }
  if (secondKit) {
    await button(page, "Комплект 2").click();
    await expect(page.locator(".wizard .avatar")).toHaveCount(0);
  }
  await button(page, "Завершить создание").click();
  await page.getByText("Лира Лунная", { exact: true }).click();
}

test("Комплекция героя сохраняется отдельно от портрета и экипировки", async ({
  page,
}) => {
  await createHero(page, false, false, true);
  const model = page.locator(".gearFigure canvas");
  await noKitSelector(page);
  await button(page, "Пиксельный портрет").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await noKitSelector(dialog);
  await button(dialog, "Сохранить портрет").click();
  const avatar = page.locator(".portraitActions img.avatar");
  await expect(avatar).toHaveJSProperty("naturalWidth", 320);
  const src = await avatar.getAttribute("src");
  await button(page, "Изменить комплекцию").click();
  await expect(button(dialog, "Грязные фантазии")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(dialog, "Мужской").click();
  await button(dialog, "Грязные фантазии").click();
  await noKitSelector(dialog);
  await button(dialog, "Сохранить комплекцию").click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(avatar).toHaveAttribute("src", src!);
  await openGear(page);
  await expect(model).toHaveAccessibleName(/Мужской персонаж.*Щит/);
});

test("Все расы меняют силуэт при смене пола и возвращаются к обычным пропорциям", async ({
  page,
}) => {
  await startHero(page);
  const picture = () =>
    page
      .locator(".gearFigure canvas")
      .evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  const images = new Set<string>();
  const toggle = button(page, "Грязные фантазии");
  for (const name of [
    "Высший эльф",
    "Человек",
    "Легконогий полурослик",
    "Холмовой дварф",
  ]) {
    await button(page, name).click();
    await showKits(page);
    for (const sex of ["Мужской", "Женский"]) {
      await button(page, sex).click();
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      const before = await picture();
      images.add(before);
      await toggle.click();
      images.add(await picture());
      await toggle.click();
      expect(await picture()).toEqual(before);
    }
    await backToIdentity(page);
  }
  expect(images.size).toBe(16);
});

test("Выбор второго комплекта сохраняется в листе воина", async ({ page }) => {
  await createHero(page, false, true);
  await openGear(page);
  await expect(page.locator(".gearFigure canvas")).toHaveAccessibleName(
    /Кожаный доспех.*Рапира/,
  );
  await expect(
    page.locator(".gearSlot").filter({ hasText: "Рапира" }),
  ).toBeVisible();
  const loot = page.locator(".lootGrid [data-loot]");
  await expect(loot).toHaveCount(7);
  await loot.locator("canvas[data-sprite=longbow]").click();
  await expect(
    page.getByText("Длинный лук", { exact: true }).last(),
  ).toBeVisible();
  await page.reload();
  await openGear(page);
  await expect(loot.locator("canvas[data-sprite=longbow]")).toHaveCount(1);
});

test("Гостевая ссылка на экипировку требует входа", async ({ page }) => {
  await page.goto("/#gear");
  await expect(button(page, "Регистрация")).toBeVisible();
  await expect(page.locator(".gearFigure")).toHaveCount(0);
  await noKitSelector(page);
});

test("Оба набора каждого класса меняют рисунок на манекене", async ({
  page,
}) => {
  await startHero(page);
  const model = page.locator(".gearFigure canvas");
  const images = new Set<string>();
  const picture = () =>
    model.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  for (const [name, count] of [
    ["Воин", [5, 7]],
    ["Плут", [7, 7]],
    ["Жрец", [7, 7]],
    ["Волшебник", [4, 4]],
  ] as const) {
    await button(page, name).click();
    await showKits(page);
    await expect(
      page.locator(".wizard .pxShowcase,.wizard .pxFrame,.wizard .avatar"),
    ).toHaveCount(0);
    for (const n of [1, 2]) {
      await button(page, "Комплект " + n).click();
      await expect(page.locator(".gearEntry canvas")).toHaveCount(count[n - 1]);
      if (name === "Воин" && n === 2)
        await expect(page.locator(".gearContents")).toContainText("Стрела ×20");
      await expect(model).toBeVisible();
      images.add(await picture());
      const list = await page.locator(".gearContents").boundingBox();
      expect((await model.boundingBox())!.x).toBeGreaterThanOrEqual(
        list!.x + list!.width - 1,
      );
    }
    await backToIdentity(page);
    await expect(button(page, name)).toHaveAttribute("aria-pressed", "true");
  }
  expect(images.size).toBe(8);
});

test("Рост манекена зависит от расы, а комплект и подставка остаются на месте", async ({
  page,
}) => {
  await startHero(page);
  await button(page, "Воин").click();
  let previousTop = -1;
  const plinths = new Set<string>();
  for (const name of [
    "Высший эльф",
    "Человек",
    "Холмовой дварф",
    "Легконогий полурослик",
  ]) {
    await button(page, name).click();
    await showKits(page);
    if (previousTop === -1) await button(page, "Комплект 2").click();
    await expect(button(page, "Комплект 2")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const model = page.locator(".gearFigure canvas");
    await expect(model).toHaveAccessibleName(/Рапира/);
    const { top, base } = await model.evaluate((el) => {
      const ctx = (el as HTMLCanvasElement).getContext("2d")!;
      const column = ctx.getImageData(48, 0, 1, 100).data;
      const index = column.findIndex((v, i) => i % 4 === 3 && v > 0);
      return {
        top: Math.floor(index / 4),
        base: ctx.getImageData(0, 103, 96, 9).data.join(","),
      };
    });
    expect(top).toBeGreaterThan(previousTop);
    previousTop = top;
    plinths.add(base);
    await backToIdentity(page);
  }
  expect(plinths.size).toBe(1);
});

test("Ширина плеч различается при одинаковом комплекте без щита", async ({
  page,
}) => {
  await startHero(page);
  await button(page, "Волшебник").click();
  let previousWidth = 0;
  for (const race of [
    "Легконогий полурослик",
    "Высший эльф",
    "Человек",
    "Холмовой дварф",
  ]) {
    await button(page, race).click();
    await showKits(page);
    await button(page, "Комплект 2").click();
    const width = await page.locator(".gearFigure canvas").evaluate((el) => {
      const { data, width } = (el as HTMLCanvasElement)
        .getContext("2d")!
        .getImageData(0, 0, 96, 112);
      const solid = (x: number, y: number) =>
        data[4 * (y * width + x) + 3] === 255;
      let top = 0;
      while (top < 100 && !solid(48, top)) top++;
      let widest = 0;
      // Measure connected pixels across the shoulders, excluding the weapon.
      for (
        let y = Math.round(top + (102 - top) * 0.4);
        y <= Math.round(top + (102 - top) * 0.48);
        y++
      ) {
        let l = 48,
          r = 48;
        while (l > 0 && solid(l - 1, y)) l--;
        while (r < 95 && solid(r + 1, y)) r++;
        widest = Math.max(widest, r - l + 1);
      }
      return widest;
    });
    expect(width, race).toBeGreaterThan(previousWidth);
    previousWidth = width;
    await backToIdentity(page);
  }
});

test("Образ проходит регистрацию, примерку и становится аватаркой выбранного героя", async ({
  page,
}) => {
  await page.goto("/#atelier");
  await button(page, "Волосы").click();
  await button(page, "Волосы: Медь").click();
  await button(page, "Сделать аватаркой").click();
  await expect(page.locator(".pendingAvatar canvas")).toBeVisible();
  await page.reload();
  await createHero(page, true);
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".pxTitle")).toContainText("Человек · Воин");
  await button(dialog, "Волосы").click();
  await expect(button(dialog, "Волосы: Медь")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(dialog, "Закрыть").click();
  await expect(page.locator(".card img.avatar")).toHaveCount(0);
  await page.locator(".card").click();
  await button(dialog, "Сохранить портрет").click();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator(".card img.avatar")).toHaveJSProperty(
    "naturalWidth",
    320,
  );
  await page.locator(".card").click();
  await button(page, "Пиксельный портрет").click();
  await button(dialog, "Волосы").click();
  await expect(button(dialog, "Волосы: Медь")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("Новые причёски различимы на портрете и в полный рост", async ({
  page,
}) => {
  await page.goto("/#atelier");
  await button(page, "Воин").click();
  await button(page, "Волосы").click();
  const styles = page.getByRole("group", { name: "Причёска", exact: true });
  const frames = page.locator(".pxCrop canvas");
  await expect(frames).toHaveCount(2);
  const full = new Set<string>(),
    portrait = new Set<string>();
  const names = [
    "Без волос",
    "Ирокез",
    "Эльфийские косы",
    "Афро",
    "Высокий пучок",
    "Эльфийский каскад",
    "Дреды",
  ];
  for (const name of names) {
    const choice = button(styles, name);
    await choice.click();
    await expect(choice).toHaveAttribute("aria-pressed", "true");
    const [body, face] = await frames.evaluateAll((nodes) =>
      nodes.map((c) => (c as HTMLCanvasElement).toDataURL()),
    );
    full.add(body);
    portrait.add(face);
  }
  expect(full.size).toBe(names.length);
  expect(portrait.size).toBe(names.length);
});

test("Короткие стрижки не дорисовывают волосы до плеч, шлем закрывает макушку", async ({
  page,
}) => {
  await page.goto("/#atelier");
  await button(page, "Человек").click();
  await button(page, "Воин").click();
  await button(page, "Волосы").click();
  const face = page.locator(".pxCrop canvas").last();
  const nape = () =>
    face.evaluate((el) =>
      Array.from(
        (el as HTMLCanvasElement).getContext("2d")!.getImageData(10, 38, 44, 10)
          .data,
      ),
    );
  await button(page, "Без волос").click();
  const bare = await nape();
  for (const cut of ["Прядь", "Кудри", "Ирокез", "Высокий пучок"]) {
    await button(page, cut).click();
    expect(await nape(), cut).toEqual(bare);
  }
  await button(page, "Наряд").click();
  await button(page, "Шлем").click();
  await button(page, "Волосы").click();
  const picture = () =>
    face.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  const helmet = await picture();
  await button(page, "Афро").click();
  expect(await picture()).toEqual(helmet);
  await button(page, "Снять головной убор").click();
  expect(await picture()).not.toEqual(helmet);
});

test("Портрет сохраняет цвет волос после перезагрузки и отмены случайного образа", async ({
  page,
}) => {
  await createHero(page);
  const open = button(page, "Пиксельный портрет");
  const dialog = page.getByRole("dialog");
  const hair = dialog.getByText("Волосы", { exact: true });
  const copper = button(dialog, "Волосы: Медь");
  await open.click();
  await expect(dialog).toBeVisible();
  await hair.click();
  await copper.click();
  await expect(copper).toHaveAttribute("aria-pressed", "true");
  const overflow = await dialog.evaluate(async (element) => {
    await document.fonts.ready;
    return Math.max(
      document.documentElement.scrollWidth - window.innerWidth,
      element.scrollWidth - element.clientWidth,
    );
  });
  expect(overflow).toBeLessThanOrEqual(1);
  await button(dialog, "Сохранить портрет").click();
  await expect(dialog).toBeHidden();
  const photo = page.locator(".portraitActions img.avatar");
  await expect(photo).toHaveJSProperty("naturalWidth", 320);
  const src = await photo.getAttribute("src");
  await page.reload();
  await expect(photo).toHaveAttribute("src", src!);
  await expect(photo).toHaveJSProperty("naturalWidth", 320);
  await open.click();
  await hair.click();
  await expect(copper).toHaveAttribute("aria-pressed", "true");
  await button(dialog, "Случайный образ").click();
  await button(dialog, "Закрыть").click();
  await expect(dialog).toBeHidden();
  await expect(photo).toHaveAttribute("src", src!);
});

test("Общий редактор сохраняет тело и аватарку в полный рост через вход и перезагрузку", async ({
  page,
}) => {
  await page.goto("/#atelier");
  await button(page, "Человек").click();
  await button(page, "Воин").click();
  await button(page, "Тело").click();
  const frames = page.locator(".pxCrop canvas");
  const pictures = () =>
    frames.evaluateAll((nodes) =>
      nodes.map((c) => (c as HTMLCanvasElement).toDataURL()),
    );
  await expect(frames).toHaveCount(2);
  const before = await pictures();
  await button(page, "Женский").click();
  for (const build of ["Стройное", "Обычное", "Крепкое"])
    await expect(button(page, build)).toBeVisible();
  await button(page, "Крепкое").click();
  await noKitSelector(page);
  const changed = await pictures();
  expect(changed[0]).not.toEqual(before[0]);
  expect(changed[1]).not.toEqual(before[1]);
  await button(page, "Грязные фантазии").click();
  const fantasy = await pictures();
  expect(fantasy[0]).not.toBe(changed[0]);
  expect(fantasy[1]).not.toBe(changed[1]);
  await button(page, "Отменить изменение").click();
  expect(await pictures()).toEqual(changed);
  await button(page, "Грязные фантазии").click();
  await button(page, "Аватарка: В полный рост").click();
  await button(page, "Волосы").click();
  await button(page, "Эльфийский каскад").click();
  await button(page, "Волосы: Бирюза").click();
  const final = await pictures();
  await button(page, "Сделать аватаркой").click();
  await expect(page.locator(".pendingAvatar canvas")).toHaveAttribute(
    "width",
    "112",
  );
  await createHero(page, true);
  const dialog = page.getByRole("dialog");
  await expect(button(dialog, "Аватарка: В полный рост")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(dialog, "Сохранить образ").click();
  await expect(page.locator(".card img.avatar")).toHaveJSProperty(
    "naturalWidth",
    320,
  );
  await page.reload();
  await page.locator(".card").click();
  await button(page, "Пиксельный портрет").click();
  await button(dialog, "Тело").click();
  for (const name of [
    "Женский",
    "Крепкое",
    "Грязные фантазии",
    "Аватарка: В полный рост",
  ]) {
    await expect(button(dialog, name)).toHaveAttribute("aria-pressed", "true");
  }
  await noKitSelector(dialog);
  await expect.poll(pictures).toEqual(final);
  await button(dialog, "Закрыть").click();
  await openGear(page);
  await expect(page.locator(".gearFigure canvas")).toHaveAccessibleName(
    /Женский персонаж.*с усиленными пропорциями.*Кольчуга/,
  );
});

test("Гость скачивает PNG эльфа-плута в мастерской", async ({ page }) => {
  await page.goto("/#atelier");
  await button(page, "Эльф").click();
  await button(page, "Плут").click();
  const downloading = page.waitForEvent("download");
  await button(page, "Скачать PNG").click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/\.png$/i);
  const png = await readFile(await download.path());
  expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
});
