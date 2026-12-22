import { it, expect } from "vitest";
import { calculateOptimalSolution as solve } from "../src/game/solver";
import { evaluateDigits as evaluate } from "../src/game/evaluator";
import {
  difficulties,
  generateDigitsWithSum,
  generatePuzzle,
} from "../src/game/generator";
import { transferValue } from "../src/game/transfer";
import { calculateMinimumTransfer } from "../src/game/efficiency";

it("matches exhaustive search including impossible totals", () => {
  for (let n = 1; n <= 12; n++)
    for (let total = 0; total <= 9 * n; total++) {
      let best = null;
      for (let a = 0; a <= n; a++)
        for (let b = 0; b <= n - a; b++) {
          if (8 * a + 6 * b === total && (!best || 3 * a + b > best.maxScore))
            best = {
              total,
              count8: a,
              count6: b,
              count0: n - a - b,
              maxScore: 3 * a + b,
            };
        }
      expect(solve(total, n)).toEqual(best);
    }
  expect(solve(38, 6)).toEqual({
    total: 38,
    count8: 4,
    count6: 1,
    count0: 1,
    maxScore: 13,
  });
  expect(solve(-2, 6)).toBeNull();
});
it("preserves all sums", () => {
  for (let n = 1; n <= 12; n++)
    for (let total = 0; total <= 9 * n; total++)
      for (let i = 0; i < 10; i++) {
        const digits = generateDigitsWithSum(total, n);
        expect(digits).toHaveLength(n);
        expect(evaluate(digits).total).toBe(total);
      }
  expect(() => generateDigitsWithSum(10, 1)).toThrow();
});
it("only generates playable puzzles", () => {
  for (const [length, minInvalidDigits] of difficulties)
    for (let i = 0; i < 100; i++) {
      const { initialDigits, solution } = generatePuzzle({
        length,
        minInvalidDigits,
      });
      const state = evaluate(initialDigits);
      expect(state.invalidCount).toBeGreaterThanOrEqual(minInvalidDigits);
      expect(solution).toEqual(solve(state.total, length));
    }
  expect(() =>
    generatePuzzle({ length: 4, minTotal: 10, maxTotal: 10 }),
  ).toThrow();
});
it("evaluates partial and completed boards", () => {
  expect(evaluate([8, 1, 8, 4, 8, 9])).toEqual({
    score: 9,
    total: 38,
    invalidCount: 3,
    isValid: false,
  });
  expect(evaluate([0, 6, 8]).isValid).toBe(true);
  expect(evaluate([]).isValid).toBe(false);
  expect(() => evaluate([10])).toThrow();
  expect(calculateMinimumTransfer([8, 1, 8, 4, 8, 9], solve(38, 6)!)).toBe(2);
});
it("preserves sum and bounds for all pairs", () => {
  for (let a = 0; a <= 9; a++)
    for (let b = 0; b <= 9; b++)
      for (let k = 0; k <= 10; k++) {
        const input = Object.freeze([a, b]);
        const result = transferValue(input, 0, 1, k);
        if (k && a >= k && b + k <= 9) {
          expect(result).toEqual([a - k, b + k]);
          expect(evaluate(result!).total).toBe(a + b);
        } else expect(result).toBeNull();
      }
  expect(transferValue([7, 8], 0, 1, "max")).toEqual([6, 9]);
  expect(transferValue([7, 8], 0, 0)).toBeNull();
});
