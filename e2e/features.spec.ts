import { test, expect } from "@playwright/test";
test("enter a code, undo reset, replay, bookmark and reopen from home", async ({
  page,
}) => {
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await click("퍼즐 코드 입력");
  await page.locator(".codeInput").fill("zzz");
  await click("다음");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.locator(".codeInput").fill("6t7");
  await click("다음");
  await click("시작하기");
  await click("즐겨찾기 추가");
  await click("힌트");
  await expect(page.locator(".origin")).toHaveCount(1);
  await click("받을 카드 보기");
  await expect(page.locator(".target")).toHaveCount(1);
  await click("닫기");
  const tiles = page.locator(".tile");
  await tiles.nth(0).click();
  await tiles.nth(1).click();
  await expect(page.locator(".tile[aria-pressed=true]")).toHaveCount(0);
  await expect(page.locator(".segments .filled")).toHaveCount(4);
  await click("초기화");
  await expect(page.locator(".tile b")).toHaveText(["7", "5", "6", "6"]);
  await click("실행 취소");
  await expect(page.locator(".tile b")).toHaveText(["6", "6", "6", "6"]);
  await click("제출");
  await expect(page.locator(".stars small")).toHaveText(["4/9", "—"]);
  await page.locator("dialog").getByText("풀이 다시보기").click();
  await expect(page.locator(".diagram b")).toHaveText(["7", "5", "6", "6"]);
  await click("재생");
  await expect(page.locator(".diagram b")).toHaveText(["6", "6", "6", "6"]);
  await page.reload();
  await click("내 퍼즐");
  await expect(page.locator(".libraryRow")).toContainText("6t7");
  await click("즐겨찾기");
  await page.getByText("6t7").click();
  await click("시작하기");
  await expect(page.locator(".tile b")).toHaveText(["7", "5", "6", "6"]);
});
test("12-card links fit, stay connected after reload and reject gaps", async ({
  page,
}) => {
  await page.goto("/?p=PCAAx2s");
  await page.getByText("시작하기", { exact: true }).click();
  await expect(page.locator(".wire")).toHaveCount(11);
  for (const [width, height] of [
    [320, 640],
    [360, 740],
    [375, 812],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page
        .locator(".actions")
        .evaluate((el) => el.getBoundingClientRect().bottom),
    ).toBeLessThanOrEqual(height);
  }
  const tiles = page.locator(".tile");
  await tiles.nth(3).click();
  await tiles.nth(4).click();
  await expect(page.locator(".guide")).toContainText("선으로 연결");
  await tiles.nth(0).click();
  await expect(page.locator(".stats strong").last()).toHaveText("1");
  await page.reload();
  await page.locator(".resume").click();
  await expect(page.locator(".wire")).toHaveCount(11);
  await expect(page.locator(".stats strong").last()).toHaveText("1");
});
test("cached game accepts shared links offline with preferences intact", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "설정" }).click();
  await page.getByLabel("색각 보정 팔레트").check();
  await page.getByRole("button", { name: "닫기" }).click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto("/?p=6t7");
  await page.getByText("시작하기", { exact: true }).click();
  await expect(page.locator(".tile b")).toHaveText(["7", "5", "6", "6"]);
  await expect(page.locator("html")).toHaveAttribute("data-accessible", "true");
  await context.setOffline(false);
});
test("the two repeat locks follow undo, refresh and reset", async ({
  page,
}) => {
  await page.goto("/?p=7GT");
  await page.getByText("시작하기", { exact: true }).click();
  const cards = page.locator(".tile");
  const locks = page.locator(".tile.locked");
  await cards.nth(1).click();
  await cards.nth(0).click();
  await expect(locks).toHaveCount(2);
  await expect(cards.nth(1)).toBeDisabled();
  await expect(cards.nth(0)).toBeDisabled();
  await page.reload();
  await page.locator(".resume").click();
  await expect(locks).toHaveCount(2);
  await cards.nth(3).click();
  await cards.nth(2).click();
  await expect(cards.nth(0)).toBeEnabled();
  await expect(cards.nth(3)).toBeDisabled();
  await page.getByText("되돌리기", { exact: true }).click();
  await expect(cards.nth(0)).toBeDisabled();
  await expect(cards.nth(3)).toBeEnabled();
  await page.getByText("초기화", { exact: true }).click();
  await expect(locks).toHaveCount(0);
});
test("one-way arrows allow only forward movement", async ({ page }) => {
  await page.goto("/?p=PCAAx2r");
  await page.getByText("시작하기", { exact: true }).click();
  await expect(page.locator(".edgeArrow")).toHaveCount(17);
  const cards = page.locator(".tile");
  const a = await cards
    .nth(0)
    .locator(".edgeArrow.down")
    .evaluate((el) => (el.classList.contains("lucide-arrow-down") ? 0 : 3));
  await cards.nth(3 - a).click();
  await cards.nth(a).click();
  await expect(page.locator(".guide")).toContainText("화살표 방향");
  await expect(page.locator(".stats strong").last()).toHaveText("0");
  await cards.nth(3 - a).click();
  await cards.nth(a).click();
  await cards.nth(3 - a).click();
  await page.reload();
  await page.locator(".resume").click();
  await expect(page.locator(".stats strong").last()).toHaveText("1");
});
