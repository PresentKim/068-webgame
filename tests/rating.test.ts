import { it, expect } from "vitest";
import { connections } from "../src/game/links";
import { adjacent, duration } from "../src/game/modes";
import { starsFor, minimumMoves, deadline } from "../src/game/rating";
import { calculateOptimalSolution } from "../src/game/solver";
import { evaluateDigits } from "../src/game/evaluator";
import { freshSave, newGame, reducer } from "../src/game/reducer";
import { restore } from "../src/storage/gameStorage";
import { transferValue } from "../src/game/transfer";

const puzzle = (initialDigits: number[]) => ({
  initialDigits,
  solution: calculateOptimalSolution(
    evaluateDigits(initialDigits).total,
    initialDigits.length,
  )!,
});
it("awards the third star only for a shortest top score", () => {
  const g = newGame(6, puzzle([8, 1, 8, 4, 8, 9]));
  const min = minimumMoves(g.puzzle, "classic");
  expect(min).toBe(2);
  expect(starsFor(g, min)).toBe(0);
  g.digits = [8, 6, 6, 6, 6, 6];
  expect(starsFor(g, min)).toBe(1);
  g.digits = [8, 0, 8, 6, 8, 8];
  g.moveCount = 4;
  expect(starsFor(g, min)).toBe(2);
  g.moveCount = 2;
  expect(starsFor(g, min)).toBe(3);
});
it("agrees with multi-source BFS on every solvable four-digit grid", () => {
  const queue: number[][] = [];
  const distances = new Map<string, number>();
  for (let i = 0; i < 10000; i++) {
    const d = String(i).padStart(4, "0").split("").map(Number);
    const e = evaluateDigits(d);
    if (
      e.isValid &&
      e.score === calculateOptimalSolution(e.total, 4)?.maxScore
    ) {
      distances.set(d.join(), 0);
      queue.push(d);
    }
  }
  for (const d of queue) {
    const distance = distances.get(d.join())!;
    expect(minimumMoves(puzzle(d), "challenge")).toBe(distance);
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++) {
        if (!adjacent(4, a, b)) continue;
        const next = transferValue(d, a, b);
        if (next && !distances.has(next.join())) {
          distances.set(next.join(), distance + 1);
          queue.push(next);
        }
      }
  }
  expect(queue.length).toBeGreaterThan(3000);
});
it("carries each bonus across the old deadline, reload and reset", () => {
  const t = 10000;
  const make = () => newGame(4, puzzle([8, 8, 7, 1]), "sprint", t);
  let save = reducer(freshSave(), { type: "NEW_GAME", game: make() });
  for (const [stars, bonus] of [
    [1, 0],
    [2, 2000],
    [3, 6000],
  ]) {
    const g = save.currentGame;
    g.digits = stars === 1 ? [6, 6, 6, 6] : [8, 8, 8, 0];
    g.moveCount = stars === 3 ? 1 : 3;
    save = reducer(save, {
      type: "SUBMIT",
      now: deadline(g) - 1,
      next: make(),
    });
    save = restore(JSON.stringify(reducer(save, { type: "RESET" })));
    expect(save.currentGame).toMatchObject({
      lastStars: stars,
      bonusMs: bonus,
      solved: stars,
    });
  }
  expect(save.records.sprintScore).toBe(22);
  expect(reducer(save, { type: "EXPIRE", now: t + duration })).toBe(save);
  expect(
    reducer(save, { type: "EXPIRE", now: t + duration + 6000 }).currentGame
      .status,
  ).toBe("expired");
});

it("matches reverse BFS on both orientations of every four-card direction board", () => {
  for (const seed of [
    [0, 0, 0, 0],
    [1, 0, 0, 0],
  ]) {
    const edge = connections("direction", seed);
    const queue: number[][] = [];
    const distances = new Map<string, number>();
    for (let i = 0; i < 10000; i++) {
      const digits = String(i).padStart(4, "0").split("").map(Number);
      const e = evaluateDigits(digits);
      if (
        e.isValid &&
        e.score === calculateOptimalSolution(e.total, 4)?.maxScore
      ) {
        queue.push(digits);
        distances.set(digits.join(), 0);
      }
    }
    for (const digits of queue) {
      const distance = distances.get(digits.join())!;
      if (connections("direction", digits)(0, 1) === edge(0, 1))
        expect(minimumMoves(puzzle(digits), "direction")).toBe(distance);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          if (!edge(j, i)) continue;
          const previous = transferValue(digits, i, j);
          if (previous && !distances.has(previous.join())) {
            distances.set(previous.join(), distance + 1);
            queue.push(previous);
          }
        }
    }
    expect(queue.length).toBeGreaterThan(3000);
  }
});
