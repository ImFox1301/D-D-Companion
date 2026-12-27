import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

const playerPassword = "E2e-Player-2026";

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const width = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(width, `Горизонтальная прокрутка на экране ${name}`).toBeLessThanOrEqual(1);
  await page.screenshot({
    animations: "disabled",
    path: test.info().outputPath(`${name}.png`),
    fullPage: true,
  });
}

async function login(page: Page, username: string, password: string) {
  await page.goto("/");
  await page.locator('[name="login"]').fill(username);
  await page.locator('[name="password"]').fill(password);
  await button(page, "Войти").click();
}

async function register(page: Page) {
  const username = `hero${randomUUID().slice(0, 8)}`;
  await page.goto("/");
  await button(page, "Регистрация").click();
  await page.locator('[name="firstName"]').fill("Павел");
  await page.locator('[name="lastName"]').fill("Иванов");
  await page.locator('[name="gender"]').selectOption("male");
  await page.locator('[name="login"]').fill(username);
  await page.locator('[name="password"]').fill(playerPassword);
  await page.locator('[name="confirm"]').fill(playerPassword);
  await button(page, "Зарегистрироваться").click();
  await expect(page.getByRole("heading", { name: "Мои персонажи" })).toBeVisible();
  return username;
}

test("Игрок регистрируется, создаёт героя и находит его после повторного входа", async ({ page }) => {
  const username = await register(page);
  await expect(button(page, "Администрирование")).toHaveCount(0);
  await button(page, "Создать персонажа").click();
  await page.locator('[name="firstName"]').fill("Лира");
  await page.locator('[name="lastName"]').fill("Лунная");
  await capture(page, "identity");
  await button(page, "Далее").click();
  const remaining = page.getByTestId("rerolls");
  await expect(remaining).toHaveText("3");
  await button(page, /Перебросить/).click();
  await expect(remaining).toHaveText("2");
  await capture(page, "attributes");
  await page.reload();
  await button(page, "Продолжить создание").click();
  await expect(page.locator('[name="firstName"]')).toHaveValue("Лира");
  await expect(page.locator('[name="lastName"]')).toHaveValue("Лунная");
  await button(page, "Далее").click();
  await expect(remaining).toHaveText("2");
  for (const count of ["1", "0"]) {
    await button(page, /Перебросить/).click();
    await expect(remaining).toHaveText(count);
  }
  await expect(button(page, /Перебросить/)).toBeDisabled();
  await button(page, "Далее").click();
  await button(page, "Завершить создание").click();
  const hero = page.getByText("Лира Лунная", { exact: true });
  await expect(hero).toBeVisible();
  await capture(page, "heroes");
  await button(page, "Выйти").click();
  await expect(button(page, "Войти")).toBeVisible();
  await login(page, username, playerPassword);
  await expect(hero).toBeVisible();
});

test("Администратор находит и блокирует зарегистрированного игрока", async ({ page, browser }) => {
  const username = await register(page);
  const admin = await browser.newPage();
  try {
    await login(admin, "e2eadmin", "Demo-Admin-2026");
    await button(admin, "Администрирование").click();
    await admin.getByPlaceholder("Поиск по логину").fill(username);
    await expect(admin.getByText(username, {exact: true})).toBeVisible();
    admin.once("dialog", dialog => dialog.accept());
    await button(admin, "Заблокировать").click();
    await expect(button(admin, "Разблокировать")).toBeVisible();
    await capture(admin, "admin");
    await page.reload();
    await expect(button(page, "Войти")).toBeVisible();
    await login(page, username, playerPassword);
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(button(page, "Создать персонажа")).toHaveCount(0);
  } finally {
    await admin.close();
  }
});
