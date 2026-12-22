import { it, expect } from "vitest";
import {
  adjacent,
  canSubmit,
  dailyPuzzle,
  dayKey,
  duration,
} from "../src/game/modes";
import { freshSave, newGame, reducer } from "../src/game/reducer";
import { restore } from "../src/storage/gameStorage";
import { calculateOptimalSolution } from "../src/game/solver";

it("repeats a daily board until Korean midnight", () => {
  const t = Date.parse("2026-12-22T14:59:59Z");
  expect(dayKey(t)).toBe("2026-12-22");
  expect(dayKey(t + 1000)).toBe("2026-12-23");
  expect(newGame(4, undefined, "daily", t).puzzle).toEqual(
    dailyPuzzle(dayKey(t - 3600000)),
  );
  expect(dailyPuzzle(dayKey(t))).not.toEqual(dailyPuzzle(dayKey(t + 1000)));
});
it("migrates the classic save without dropping settings or progress", () => {
  const old = freshSave();
  old.statistics.gamesCompleted = 9;
  old.settings.soundEnabled = true;
  expect(
    restore(
      JSON.stringify(old, (k, v) =>
        ["mode", "records", "solved"].includes(k) ? undefined : v,
      ),
    ),
  ).toEqual(old);
});
it("rejects wrapping, diagonals and distant transfers and accepts vertical moves", () => {
  const game = newGame(6, undefined, "challenge");
  game.digits = [1, 2, 3, 4, 5, 6];
  const save = { ...freshSave(), currentGame: { ...game, selectedIndex: 2 } };
  for (const index of [0, 3, 4])
    expect(reducer(save, { type: "TRANSFER", index })).toBe(save);
  expect(
    reducer(save, { type: "TRANSFER", index: 5 }).currentGame.digits,
  ).toEqual([1, 2, 2, 4, 5, 7]);
  for (const n of [4, 6, 8, 10, 12]) {
    const seen = new Set([0]);
    for (const a of seen)
      for (let i = 0; i < n; i++) if (adjacent(n, a, i)) seen.add(i);
    expect(seen.size).toBe(n);
  }
});
it("requires the optimum and minimum units in efficiency", () => {
  const g = newGame(
    6,
    {
      initialDigits: [8, 1, 8, 4, 8, 9],
      solution: calculateOptimalSolution(38, 6)!,
    },
    "efficiency",
  );
  g.digits = [8, 0, 8, 6, 8, 8];
  g.transferredAmount = 3;
  expect(canSubmit(g)).toBe(false);
  g.transferredAmount = 2;
  expect(canSubmit(g)).toBe(true);
  g.mode = "challenge";
  g.digits = [8, 6, 6, 6, 6, 6];
  expect(canSubmit(g)).toBe(false);
});
it("preserves the sprint clock across submissions, resets and reloads, rejects late scores", () => {
  const t = 123000;
  const make = () => newGame(4, undefined, "sprint", t);
  let save = reducer(freshSave(), { type: "NEW_GAME", game: make() });
  const solved = () => ({
    ...save,
    currentGame: { ...save.currentGame, digits: [0, 6, 8, 8] },
  });
  save = reducer(solved(), {
    type: "SUBMIT",
    now: t + 4000,
    next: newGame(4, undefined, "sprint", t + 4000),
  });
  save = restore(JSON.stringify(reducer(save, { type: "RESET" })));
  expect(save.currentGame).toMatchObject({ startedAt: t, solved: 1 });
  const ended = reducer(solved(), {
    type: "SUBMIT",
    now: t + duration,
    next: make(),
  });
  expect(ended.currentGame.status).toBe("expired");
  expect(ended.records.sprint).toBe(1);
  expect(ended.statistics.gamesCompleted).toBe(1);
});
