import { test, expect, type Page } from "@playwright/test";
import { calculateOptimalSolution } from "../src/game/solver";
async function choose(page: Page, name: string) {
  await page.locator(".chooseMode").click();
  await page.locator(".modeList").getByText(name, { exact: true }).click();
}
async function solve(page: Page) {
  const tiles = page.locator(".tile");
  const digits = (await tiles.locator("b").allTextContents()).map(Number);
  const { count0, count6 } = calculateOptimalSolution(
    digits.reduce((a, b) => a + b),
    digits.length,
  )!;
  const order = digits.map((_, i) => i).sort((a, b) => digits[a] - digits[b]);
  const goal = digits.map((_, i) =>
    order.indexOf(i) < count0 ? 0 : order.indexOf(i) < count0 + count6 ? 6 : 8,
  );
  for (let i = 0; i < digits.length; i++) {
    if (digits[i] <= goal[i]) continue;
    await tiles.nth(i).click();
    while (digits[i] > goal[i]) {
      const j = digits.findIndex((d, k) => d < goal[k]);
      await tiles.nth(j).click();
      digits[i]--;
      digits[j]++;
    }
    if (digits[i]) await tiles.nth(i).click();
  }
  await page.getByText("제출", { exact: true }).click();
}
test("daily and efficiency record results", async ({ page }) => {
  await page.goto("/");
  await page.getByText("새 게임 시작", { exact: true }).click();
  await choose(page, "데일리");
  const digits = await page.locator(".tile b").allTextContents();
  await solve(page);
  await expect(page.getByRole("dialog")).toContainText("최고 기록");
  await page.reload();
  await page.locator(".resume").click();
  await page.getByText("다시 도전").click();
  expect(await page.locator(".tile b").allTextContents()).toEqual(digits);
  await choose(page, "효율성");
  await solve(page);
  await expect(page.getByRole("dialog")).toContainText("최대 점수 달성");
  await expect(page.locator(".stars .earned")).toHaveCount(3);
});
test("challenge uses only grid edges and restores after reload", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("새 게임 시작", { exact: true }).click();
  await choose(page, "도전");
  await expect(page.locator(".grid .tile")).toHaveCount(6);
  const tiles = page.locator(".tile");
  const a = (await tiles.locator("b").allTextContents()).map(Number);
  const i = a.findIndex((v) => v > 0);
  await tiles.nth(i).click();
  await tiles.nth(((i + 2) % 3) + 3 * (1 - Math.floor(i / 3))).click();
  await expect(page.getByRole("status")).toContainText("상하좌우");
  await expect(page.getByText("되돌리기")).toBeDisabled();
  await page.reload();
  await page.locator(".resume").click();
  await expect(page.locator(".grid .tile[aria-pressed=true]")).toHaveCount(1);
});
test("timed round advances and ends on deadline", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByText("새 게임 시작", { exact: true }).click();
  await choose(page, "타임 어택");
  await expect(page.locator(".tile")).toHaveCount(4);
  await solve(page);
  await expect(page.locator(".mission")).toContainText("1문제 해결");
  await page.reload();
  await page.locator(".resume").click();
  await expect(page.locator(".mission")).toContainText("1문제 해결");
  await expect(page.locator(".bonus")).toContainText("+4초");
  await expect(page.locator(".bonus .earned")).toHaveCount(3);
  await page.clock.fastForward(95000);
  await expect(page.getByRole("dialog")).toContainText("시간 종료");
  await page.reload();
  await page.locator(".resume").click();
  await expect(page.getByRole("dialog")).toContainText("최고 기록 1문제");
});
