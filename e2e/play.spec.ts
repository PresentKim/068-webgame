import { test, expect } from "@playwright/test";
import { calculateOptimalSolution } from "../src/game/solver";

test("solve a random game via the board, retry and restore", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const tiles = page.locator(".tile");
  const read = async () =>
    (await tiles.locator("b").allTextContents()).map(Number);
  const press = async (i: number) =>
    isMobile ? tiles.nth(i).tap() : tiles.nth(i).click();
  await expect(tiles).toHaveCount(6);
  const start = await read();
  const total = start.reduce((a, b) => a + b);
  const { count0, count6, maxScore } = calculateOptimalSolution(total, 6)!;
  const submit = page.getByRole("button", { name: "제출" });
  await expect(submit).toBeDisabled();
  const source = start.findIndex((x) => x > 0);
  await press(source);
  await press(start.findIndex((x, i) => x < 9 && i !== source));
  const changed = await read();
  expect(changed).not.toEqual(start);
  await page.reload();
  await expect(tiles).toHaveCount(6);
  expect(await read()).toEqual(changed);
  await page.getByText("되돌리기").click();
  expect(await read()).toEqual(start);
  await press(source);
  await press(start.findIndex((x, i) => x < 9 && i !== source));
  await page.getByText("초기화").click();
  expect(await read()).toEqual(start);
  const order = start.map((_, i) => i).sort((a, b) => start[a] - start[b]);
  const goal = start.map((_, i) =>
    order.indexOf(i) < count0 ? 0 : order.indexOf(i) < count0 + count6 ? 6 : 8,
  );
  for (let k = 0; k < 54; k++) {
    const digits = await read();
    expect(digits.reduce((a, b) => a + b)).toBe(total);
    const from = digits.findIndex((x, i) => x > goal[i]);
    if (from < 0) break;
    await press(from);
    await press(digits.findIndex((x, i) => x < goal[i]));
    if (digits[from] > 1) await press(from);
  }
  expect(await read()).toEqual(goal);
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole("dialog")).toContainText(
    maxScore + " / " + maxScore + "점",
  );
  await page.reload();
  await page.getByText("다시 도전").click();
  expect(await read()).toEqual(start);
  await page.getByRole("button", { name: "통계" }).click();
  await expect(page.getByRole("dialog")).toContainText("최대 점수 달성 1회");
});

test("settings, all sizes and corrupted save", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("068:save:v1", "{"));
  await page.reload();
  await page.getByRole("button", { name: "설정" }).click();
  await page.getByLabel("화면 테마").selectOption("dark");
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  if (isMobile) await page.setViewportSize({ width: 320, height: 680 });
  for (const n of [4, 8, 10, 12, 6]) {
    await page.getByLabel("자리수").selectOption(String(n));
    await expect(page.locator(".tile")).toHaveCount(n);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("oversized transfer, MAX and suboptimal submission", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".tile")).toHaveCount(6);
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("068:save:v1")!);
    const initialDigits = [8, 7, 5, 6, 6, 6];
    data.currentGame.digits = initialDigits;
    data.currentGame.puzzle = {
      initialDigits,
      solution: { total: 38, count0: 1, count6: 1, count8: 4, maxScore: 13 },
    };
    localStorage.setItem("068:save:v1", JSON.stringify(data));
  });
  await page.reload();
  const tiles = page.locator(".tile");
  await page.getByRole("group").getByText("3").click();
  await tiles.nth(1).click();
  await tiles.nth(0).click();
  await expect(page.getByText("되돌리기")).toBeDisabled();
  await page.getByText("MAX").click();
  await tiles.nth(0).click();
  await expect(tiles.nth(0).locator("b")).toHaveText("9");
  await expect(tiles.nth(1)).toHaveAttribute("aria-pressed", "true");
  await page.getByText("초기화").click();
  await tiles.nth(1).click();
  await tiles.nth(2).click();
  await page.getByText("제출", { exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("8 / 13점");
});
