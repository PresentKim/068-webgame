import { test, expect } from "@playwright/test";
import { calculateOptimalSolution } from "../src/game/solver";

test("solve a random game via the board, retry and restore", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await page.getByText("새 게임 시작", { exact: true }).click();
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
  await expect(tiles.nth(source).locator(".face")).toHaveCSS(
    "animation-name",
    "selected-card",
  );
  await expect(
    page.locator('.tile[aria-pressed="false"] .face').first(),
  ).toHaveCSS("animation-name", "none");
  await press(start.findIndex((x, i) => x < 9 && i !== source));
  const changed = await read();
  expect(changed).not.toEqual(start);
  await page.reload();
  await page.locator(".resume").click();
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
    if ((await tiles.nth(from).getAttribute("aria-pressed")) === "true")
      await press(from);
  }
  expect(await read()).toEqual(goal);
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.locator(".stars span").first()).toHaveText("완성");
  await expect(page.locator(".stars small").first()).toHaveText(
    maxScore + "/" + maxScore,
  );
  const awards = page.locator(".stars .award");
  await expect(awards).toHaveCount(3);
  const delays = await awards.evaluateAll((nodes) =>
    nodes.map((node) => parseFloat(getComputedStyle(node).animationDelay)),
  );
  expect(delays[0]).toBeLessThan(delays[1]);
  expect(delays[1]).toBeLessThan(delays[2]);
  const starsBox = await page.locator(".stars .slot").nth(1).boundingBox();
  const scoreBox = await page.locator(".stars small").first().boundingBox();
  expect(scoreBox!.y).toBeGreaterThan(starsBox!.y + starsBox!.height);
  await page.reload();
  await page.locator(".resume").click();
  await page.getByText("다시 도전").click();
  expect(await read()).toEqual(start);
  await page.getByRole("button", { name: "통계" }).click();
  await expect(page.getByRole("dialog")).toContainText("최대 점수 달성 1회");
});

test("settings, all sizes and corrupted save", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.getByText("새 게임 시작", { exact: true }).click();
  await page.evaluate(() => localStorage.setItem("068:save:v1", "{"));
  await page.reload();
  await page.getByRole("button", { name: "설정" }).click();
  await page.getByLabel("화면 테마").selectOption("dark");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.getByText("새 게임 시작").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  if (isMobile) await page.setViewportSize({ width: 320, height: 680 });
  for (const n of [4, 8, 10, 12, 6]) {
    await page.getByRole("button", { name: /^카드 수 ·/ }).click();
    const picker = page.getByRole("dialog", { name: "카드 수" });
    await expect(picker.getByRole("button", { pressed: true })).toHaveCount(1);
    await picker
      .getByRole("button", { name: "카드 " + n + "장", exact: true })
      .click();
    await expect(picker).toHaveCount(0);
    await expect(page.locator(".tile")).toHaveCount(n);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("single moves, no score target and one-star submission", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("새 게임 시작", { exact: true }).click();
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
  await page.locator(".resume").click();
  const tiles = page.locator(".tile");
  await expect(page.getByText("MAX")).toHaveCount(0);
  await expect(page.locator(".stats")).not.toContainText("13");
  await tiles.nth(1).click();
  await tiles.nth(0).click();
  await tiles.nth(0).click();
  await expect(page.locator(".stats strong").last()).toHaveText("1");
  await expect(tiles.nth(0).locator("b")).toHaveText("9");
  await expect(tiles.nth(1)).toHaveAttribute("aria-pressed", "true");
  await page.getByText("초기화").click();
  await tiles.nth(1).click();
  await tiles.nth(2).click();
  await page.getByText("제출", { exact: true }).click();
  await expect(page.locator(".stars small")).toHaveText(["8/13", "—"]);
  await expect(page.locator(".stars .earned")).toHaveCount(1);
});

test("two stars appear immediately with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByText("새 게임 시작", { exact: true }).click();
  await expect(page.locator(".tile")).toHaveCount(6);
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("068:save:v1")!);
    const initialDigits = [7, 5, 0, 0, 0, 0];
    data.currentGame.digits = initialDigits;
    data.currentGame.puzzle = {
      initialDigits,
      solution: { total: 12, count0: 4, count6: 2, count8: 0, maxScore: 2 },
    };
    localStorage.setItem("068:save:v1", JSON.stringify(data));
  });
  await page.reload();
  await page.locator(".resume").click();
  await page.locator(".tile").first().click();
  await expect(page.locator(".face").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  for (const i of [2, 0, 2, 1]) await page.locator(".tile").nth(i).click();
  await page.getByText("제출", { exact: true }).click();
  await expect(page.locator(".stars .award")).toHaveCount(2);
  await expect(page.locator(".award").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(page.locator(".stars span")).toHaveText([
    "완성",
    "최대 점수2/2",
    "최소 이동2/1",
  ]);
});

test("transfers bounce only the two changed faces and preserve selection", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("새 게임 시작", { exact: true }).click();
  await expect(page.locator(".tile")).toHaveCount(6);
  const tiles = page.locator(".tile");
  const digits = (await tiles.locator("b").allTextContents()).map(Number);
  const source = digits.findIndex((n) => n >= 3);
  const dest = digits.findIndex((n, i) => i !== source && n <= 7);
  await tiles.nth(source).click();
  const sample = () =>
    page.evaluate(
      async ({ source, dest }) => {
        const buttons = document.querySelectorAll<HTMLButtonElement>(".tile");
        buttons[dest].click();
        await Promise.resolve();
        const effect = (i: number, id: string) =>
          buttons[i]
            .querySelector(".face")!
            .getAnimations({ subtree: true })
            .find((a) => a.id === id)!;
        for (const animation of [
          effect(source, "transfer-bounce"),
          effect(dest, "transfer-bounce"),
          effect(source, "transfer-slide"),
          effect(dest, "transfer-slide"),
        ]) {
          animation.pause();
          animation.currentTime = 60;
        }
        const scale = (i: number) =>
          Number(getComputedStyle(buttons[i].querySelector(".face")!).scale);
        const digit = (i: number) => buttons[i].querySelector("b")!;
        const y = (i: number) =>
          new DOMMatrix(getComputedStyle(digit(i)).transform).m42;
        return {
          sender: scale(source),
          receiver: scale(dest),
          old: [source, dest].map((i) => Number(digit(i).dataset.previous)),
          offsets: [y(source), y(dest)],
          count: document
            .getAnimations()
            .filter((a) => a.id.startsWith("transfer-")).length,
        };
      },
      { source, dest },
    );
  for (let i = 0; i < 2; i++) {
    const { sender, receiver, count, old, offsets } = await sample();
    expect(count).toBe(4);
    expect(old).toEqual([digits[source] - i, digits[dest] + i]);
    expect(offsets[0]).toBeLessThan(0);
    expect(offsets[1]).toBeGreaterThan(0);
    expect(sender).toBeLessThan(1);
    expect(receiver).toBeGreaterThan(1);
  }
  await expect(tiles.nth(source).locator(".face")).toHaveCSS(
    "animation-name",
    "selected-card",
  );
  await page.getByText("되돌리기").click();
  expect(
    await page.evaluate(
      () =>
        document.getAnimations().filter((a) => a.id.startsWith("transfer-"))
          .length,
    ),
  ).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tiles.nth(source).click();
  await tiles.nth(dest).click();
  expect(
    await page.evaluate(
      () =>
        document.getAnimations().filter((a) => a.id.startsWith("transfer-"))
          .length,
    ),
  ).toBe(0);
});

test("returning players can resume or confirm a mode before discarding progress", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  const start = page.getByRole("button", { name: "새 게임 시작" });
  await expect(start).toBeVisible();
  await expect(page.locator(".tile")).toHaveCount(0);
  await expect(page.locator(".resume")).toHaveCount(0);
  await page.clock.fastForward(30000);
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("068:save:v1")!));
  expect((await saved()).statistics).toMatchObject({
    gamesStarted: 0,
    totalPlayTimeMs: 0,
  });
  await start.click();
  await expect(page.locator(".tile")).toHaveCount(6);
  const first = await saved();
  const digits: number[] = first.currentGame.digits;
  const i = digits.findIndex((d) => d > 0);
  await page.locator(".tile").nth(i).click();
  await page
    .locator(".tile")
    .nth(digits.findIndex((d, j) => j !== i && d < 9))
    .click();
  await page.reload();
  await expect(start).toHaveCount(0);
  await expect(page.locator(".home button").first()).toContainText(
    "진행 중인 게임 이어 하기",
  );
  const progress = await saved();
  await page
    .locator(".modeGroup")
    .getByText("거리의 제약", { exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "진행 중인 게임이 삭제됩니다",
  );
  await page.getByText("취소", { exact: true }).click();
  expect(await saved()).toEqual(progress);
  await page.locator(".modeGroup").getByText("클래식", { exact: true }).click();
  await page.locator("dialog .primary").click();
  await expect(page.locator(".tile")).toHaveCount(6);
  const second = await saved();
  expect(second.currentGame.id).not.toBe(first.currentGame.id);
  expect(second.currentGame).toMatchObject({
    moveCount: 0,
    selectedIndex: null,
    mode: "classic",
    history: [],
  });
  expect(second.statistics.gamesStarted).toBe(2);
});
