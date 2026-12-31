import { test, expect } from "@playwright/test";
test.use({ locale: "en-US" });
test("language follows the browser and persists without changing gameplay", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Start new game", { exact: true }).click();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("068 · Number Puzzle");
  await button("Game mode · Classic").click();
  await page.getByText("Daily", { exact: true }).click();
  await button("Start").click();
  const tiles = page.locator(".tile");
  const digits = (await tiles.locator("b").allTextContents()).map(Number);
  const from = digits.findIndex((d) => d > 0);
  await tiles.nth(from).click();
  await tiles.nth(digits.findIndex((d, i) => i !== from && d < 9)).click();
  const after = await tiles.locator("b").allTextContents();
  await button("Settings").click();
  await page.getByLabel("Language").selectOption("ko");
  await expect(html).toHaveAttribute("lang", "ko");
  await button("닫기").click();
  await page.reload();
  await page.locator(".resume").click();
  await expect(button("게임 모드 · 데일리")).toBeVisible();
  expect(await tiles.locator("b").allTextContents()).toEqual(after);
  await button("되돌리기").click();
  expect((await tiles.locator("b").allTextContents()).map(Number)).toEqual(
    digits,
  );
  await button("설정").click();
  await page.getByLabel("언어").selectOption("auto");
  await button("Close").click();
  await expect(html).toHaveAttribute("lang", "en");
  await expect(page.getByRole("status")).toHaveText(
    "Choose a tile to send from.",
  );
});
test("English fits a narrow screen across all modes", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  await page.getByText("Start new game", { exact: true }).click();
  for (const name of [
    "Classic",
    "Distance limit",
    "Repetition limit",
    "Direction limit",
    "Broken Links",
    "Daily",
    "Efficiency",
    "Time Attack",
  ]) {
    await page.locator(".chooseMode").click();
    await page.getByText(name, { exact: true }).last().click();
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.locator(".chooseMode")).toHaveText(name, {
      timeout: 7500,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(await page.locator("main").innerText()).not.toMatch(/[가-힣]/);
  }
});

test("the heading uses the tab icon on the welcome and game screens", async ({
  page,
}) => {
  await page.goto("/");
  const logo = page.getByRole("heading", { name: "068" }).getByRole("img");
  const icon = await page
    .locator('link[rel="icon"]')
    .evaluate((link: HTMLLinkElement) => link.href);
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(logo).toHaveAttribute("src", icon);
    await logo.evaluate((img: HTMLImageElement) => img.decode());
    const bounds = await logo.boundingBox();
    expect(bounds?.width).toBeGreaterThan(0);
    expect(bounds?.width).toBe(bounds?.height);
    if (theme === "light")
      await page.getByText("Start new game", { exact: true }).click();
  }
});
