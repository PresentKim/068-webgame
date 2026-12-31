import { test, expect } from "@playwright/test";

test("mode picker confirms before replacing an untouched game and cancels safely", async ({
  page,
}) => {
  await page.goto("/?p=6t7");
  await expect(page.locator(".boardPreview .diagram")).not.toBeVisible();
  await page.locator(".boardPreview summary").click();
  await expect(page.locator(".boardPreview b")).toHaveText([
    "7",
    "5",
    "6",
    "6",
  ]);
  await expect(page.locator(".tile")).toHaveCount(0);
  await page.locator("dialog .primary").click();
  const current = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("068:save:v1")!).currentGame,
    );
  const game = await current();
  await page.locator(".chooseMode").click();
  const modal = page.getByRole("dialog");
  await expect(modal.locator(".resume")).toContainText(
    "진행 중인 게임 이어 하기",
  );
  await modal.getByText("방향의 제약", { exact: true }).click();
  await expect(modal).toContainText("진행 중인 게임이 삭제됩니다");
  await modal.getByText("취소").click();
  expect(await current()).toEqual(game);
  await page.locator(".chooseMode").click();
  await modal.locator(".resume").click();
  await expect(modal).not.toBeVisible();
  expect(await current()).toEqual(game);
  await page.reload();
  await page.locator(".home").getByText("방향의 제약", { exact: true }).click();
  await expect(modal).toContainText("삭제됩니다");
  await modal.locator(".primary").click();
  await expect(page.locator(".chooseMode")).toHaveText("방향의 제약");
  expect((await current()).id).not.toBe(game.id);
});

test("social preview is available without JavaScript on shared links", async ({
  browser,
  baseURL,
  request,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/?p=PCAAx2o");
  const url = "https://presentkim.github.io/068-webgame/";
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    url,
  );
  for (const name of ["description", "twitter:description", "twitter:title"])
    await expect(page.locator('meta[name="' + name + '"]')).toHaveAttribute(
      "content",
      /068|0, 6, 8/,
    );
  for (const name of ["og:description", "og:title", "og:image:alt"])
    await expect(page.locator('meta[property="' + name + '"]')).toHaveAttribute(
      "content",
      /068|0, 6, 8/,
    );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
  for (const selector of [
    'meta[name="twitter:image"]',
    'meta[property="og:image"]',
  ])
    await expect(page.locator(selector)).toHaveAttribute(
      "content",
      url + "preview.png",
    );
  const img = await request.get("/preview.png");
  expect(img.headers()["content-type"]).toContain("image/png");
  const data = await img.body();
  expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([1200, 630]);
  await page.close();
});
