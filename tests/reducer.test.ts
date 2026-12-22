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
  expect(moved.currentGame.selectedIndex).toBe(1);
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
it("retains selection and totals across mixed amounts until depleted", () => {
  const game = newGame(6, {
    initialDigits: [8, 1, 8, 4, 8, 9],
    solution: calculateOptimalSolution(38, 6)!,
  });
  let save = { ...freshSave(), currentGame: game };
  save = reducer(save, { type: "SELECT_DIGIT", index: 5 });
  save = reducer(save, { type: "SET_TRANSFER_AMOUNT", amount: 3 });
  const before = save;
  expect(reducer(save, { type: "TRANSFER", index: 0 })).toBe(save);
  save = reducer(save, { type: "TRANSFER", index: 3 });
  expect(save.currentGame).toMatchObject({
    selectedIndex: 5,
    transferredAmount: 3,
    moveCount: 1,
  });
  save = reducer(save, { type: "SET_TRANSFER_AMOUNT", amount: "max" });
  const moved = reducer(save, { type: "TRANSFER", index: 1 });
  expect(moved.currentGame).toMatchObject({
    selectedIndex: null,
    transferredAmount: 9,
    moveCount: 2,
  });
  expect(restore(JSON.stringify(moved))).toEqual(moved);
  const undo = reducer(moved, { type: "UNDO" });
  expect(undo.currentGame).toEqual({
    ...save.currentGame,
    selectedIndex: null,
  });
  expect(reducer(undo, { type: "UNDO" }).currentGame.digits).toEqual(
    before.currentGame.digits,
  );
});
