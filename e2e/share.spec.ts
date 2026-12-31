import { test, expect } from "@playwright/test";
import { encodePuzzle } from "../src/game/share";

test("share the initial Challenge after moving and preserve progress when declining", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/?p=PCAAx2o");
  await expect(page.locator("dialog")).toContainText("거리의 제약");
  await page.getByText("시작하기", { exact: true }).click();
  await expect(page.locator(".tile b")).toHaveText("408899959199".split(""));
  await page.locator(".tile").nth(0).click();
  await page.locator(".tile").nth(1).click();
  await page.getByRole("button", { name: "퍼즐 공유" }).click();
  await page.getByText("링크 복사").click();
  await expect(page.getByText("복사 완료")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toBe(page.url() + "?p=PCAAx2o");
  await page.goto(link);
  await page.getByRole("button", { name: "닫기" }).click();
  await page.locator(".resume").click();
  await expect(page.locator(".tile b")).toHaveText("318899959199".split(""));
  await page.goto("/?p=zzz");
  await expect(page.getByRole("alert")).toContainText("올바르지");
});
test("shared Daily survives reload and retry without changing the daily record", async ({
  page,
}) => {
  const digits = [7, 5, 0, 0, 0, 0];
  await page.goto("/?p=" + encodePuzzle("daily", digits));
  await page.getByText("시작하기", { exact: true }).click();
  await page.reload();
  await page.locator(".resume").click();
  await expect(page.locator(".mission")).toContainText("데일리 연습");
  await page.locator(".tile").nth(0).click();
  await page.locator(".tile").nth(1).click();
  await page.getByText("제출", { exact: true }).click();
  await expect(page.locator("dialog")).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("068:save:v1")!).records.daily,
    ),
  ).toEqual({});
  await page.getByText("다시 도전").click();
  await expect(page.locator(".tile b")).toHaveText(digits.map(String));
});
