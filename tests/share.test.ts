import { it, expect } from "vitest";
import { encodePuzzle, decodePuzzle } from "../src/game/share";
import { repeatPuzzle } from "../src/game/repetition";
import { modes } from "../src/game/modes";
import { difficulties, generatePuzzle } from "../src/game/generator";
import { calculateOptimalSolution } from "../src/game/solver";
import { evaluateDigits } from "../src/game/evaluator";

it("pins the 12-card Challenge link", () => {
  const digits = [4, 0, 8, 8, 9, 9, 9, 5, 9, 1, 9, 9];
  expect(encodePuzzle("challenge", digits)).toBe("PCAAx2o");
  expect(decodePuzzle("PCAAx2o")).toMatchObject({
    mode: "challenge",
    puzzle: { initialDigits: digits },
  });
});
it("round trips every allowed mode and size", () => {
  for (const mode of modes)
    for (const length of difficulties.keys()) {
      if (
        (mode === "daily" && length !== 6) ||
        (mode === "sprint" && length > 8)
      )
        continue;
      for (let i = 0; i < 50; i++) {
        const puzzle =
          mode === "repeat" ? repeatPuzzle(length) : generatePuzzle({ length });
        const code = encodePuzzle(mode, puzzle.initialDigits);
        expect(code).toHaveLength(length / 2 + 1);
        expect(decodePuzzle(code)).toEqual({ mode, puzzle });
      }
    }
});
it("preserves every solvable unfinished four-card array including leading zeros", () => {
  for (let i = 0; i < 10000; i++) {
    const digits = String(i).padStart(4, "0").split("").map(Number);
    const { total, isValid } = evaluateDigits(digits);
    if (isValid || !calculateOptimalSolution(total, 4)) continue;
    expect(
      decodePuzzle(encodePuzzle("classic", digits))?.puzzle.initialDigits,
    ).toEqual(digits);
  }
});
it("rejects malformed, reserved, out-of-range and unplayable inputs", () => {
  for (const code of [
    "",
    "aB",
    "00000000",
    "a-B",
    "zzz",
    "zzzzzzz",
    "000",
    "00L",
    "00Q",
    "00R",
    "00N",
    "0AB\n",
  ])
    expect(decodePuzzle(code)).toBeNull();
  expect(() => encodePuzzle("classic", [0, 0, 7, 6])).toThrow();
  expect(() =>
    encodePuzzle("sprint", [0, 0, 0, 0, 0, 0, 0, 0, 7, 5]),
  ).toThrow();
});
