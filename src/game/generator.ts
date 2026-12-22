import { calculateOptimalSolution, type OptimalSolution } from "./solver";
import { evaluateDigits } from "./evaluator";
import { randomInt, shuffle } from "./random";
export interface Puzzle {
  initialDigits: number[];
  solution: OptimalSolution;
}
export interface PuzzleOptions {
  length: number;
  minTotal?: number;
  maxTotal?: number;
  minInvalidDigits?: number;
}
export const difficulties = new Map([
  [4, 2],
  [6, 3],
  [8, 4],
  [10, 6],
  [12, 8],
]);

// Only draw digits that leave a feasible remainder. Shuffling removes position bias,
// but the resulting distribution over all possible boards is not uniform.
export function generateDigitsWithSum(
  total: number,
  length: number,
  random = Math.random,
) {
  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    !Number.isSafeInteger(total) ||
    total < 0 ||
    total > length * 9
  )
    throw new RangeError("Invalid size or sum");
  const digits: number[] = [];
  for (let left = length - 1; left >= 0; left--) {
    const value = randomInt(
      Math.max(0, total - left * 9),
      Math.min(9, total),
      random,
    );
    digits.push(value);
    total -= value;
  }
  return shuffle(digits, random);
}

export function generatePuzzle(
  {
    length,
    minTotal = length * 2,
    maxTotal = length * 8,
    minInvalidDigits = 2,
  }: PuzzleOptions,
  random = Math.random,
): Puzzle {
  if (
    ![length, minTotal, maxTotal, minInvalidDigits].every(
      Number.isSafeInteger,
    ) ||
    length < 2 ||
    minTotal < 0 ||
    minTotal > maxTotal ||
    minInvalidDigits < 1 ||
    minInvalidDigits > length
  )
    throw new RangeError("Invalid options");
  const candidates: OptimalSolution[] = [];
  for (let total = minTotal; total <= Math.min(maxTotal, length * 8); total++) {
    const solution = calculateOptimalSolution(total, length);
    if (solution?.maxScore) candidates.push(solution);
  }
  if (!candidates.length) throw new Error("No solvable totals");
  // Guard against impossible difficulty constraints.
  for (let attempt = 0; attempt < 1000; attempt++) {
    const solution = candidates[randomInt(0, candidates.length - 1, random)];
    const initialDigits = generateDigitsWithSum(solution.total, length, random);
    if (evaluateDigits(initialDigits).invalidCount >= minInvalidDigits)
      return { initialDigits, solution };
  }
  throw new Error("Could not generate puzzle");
}
