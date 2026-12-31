import { expect, it } from "vitest";
import { freshSave, newGame, reducer } from "../src/game/reducer";
import { calculateOptimalSolution } from "../src/game/solver";
import { restore } from "../src/storage/gameStorage";
it("keeps history, restores progress and supports lower scores", () => {
  const save = freshSave();
  save.currentGame = newGame(6, {
    initialDigits: [8, 7, 5, 6, 6, 6],
    solution: calculateOptimalSolution(38, 6)!,
  });
  const selected = reducer(save, { type: "SELECT_DIGIT", index: 1 });
  expect(reducer(save, { type: "SUBMIT", now: 1 })).toBe(save);
  expect(reducer(selected, { type: "TRANSFER", index: 1 })).toBe(selected);
  const moved = reducer(selected, { type: "TRANSFER", index: 2 });
  expect(moved.currentGame.selectedIndex).toBeNull();
  expect(restore(JSON.stringify(moved))).toEqual(moved);
  expect(reducer(moved, { type: "UNDO" })).toEqual(save);
  expect(reducer(moved, { type: "RESET" })).toEqual(save);
  const result = reducer(moved, { type: "SUBMIT", now: Date.now() });
  expect(result.statistics).toMatchObject({
    perfectGames: 0,
    totalScore: 8,
    gamesCompleted: 1,
  });
  expect(reducer(result, { type: "SUBMIT", now: 5 })).toBe(result);
  expect(restore(JSON.stringify(result))).toEqual(result);
});
it("recovers corrupt saves", () => {
  const bad = freshSave();
  bad.currentGame.digits = [12];
  for (const raw of ["{", "{}", JSON.stringify(bad)])
    expect(restore(raw).currentGame.digits).toHaveLength(6);
});
it("migrates previous multi-unit transfers into single undo steps", () => {
  const save = freshSave();
  const game = newGame(6, {
    initialDigits: [8, 1, 8, 4, 8, 9],
    solution: calculateOptimalSolution(38, 6)!,
  });
  const legacy = {
    ...game,
    transferAmount: "max",
    digits: [8, 7, 8, 7, 8, 0],
    moveCount: 2,
    transferredAmount: 9,
    history: [
      { digits: game.digits, moveCount: 0, transferredAmount: 0 },
      { digits: [8, 1, 8, 7, 8, 6], moveCount: 1, transferredAmount: 3 },
    ],
  };
  let restored = restore(JSON.stringify({ ...save, currentGame: legacy }));
  expect(restored.currentGame.moveCount).toBe(9);
  expect(restore(JSON.stringify(restored))).toEqual(restored);
  for (let i = 8; i >= 0; i--) {
    const before = restored.currentGame.digits;
    restored = reducer(restored, { type: "UNDO" });
    expect(restored.currentGame.moveCount).toBe(i);
    expect(
      before.reduce(
        (a, x, j) => a + Math.abs(x - restored.currentGame.digits[j]),
        0,
      ),
    ).toBe(2);
  }
  expect(restored.currentGame.digits).toEqual(game.digits);
});
