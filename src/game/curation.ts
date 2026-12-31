import { calculateMinimumTransfer } from "./efficiency";
import {
  difficulties,
  generateDigitsWithSum,
  generatePuzzle,
  type Puzzle,
} from "./generator";
import { evaluateDigits } from "./evaluator";
import { calculateOptimalSolution, type OptimalSolution } from "./solver";
import { randomInt } from "./random";

// Trading three eights and a zero for four sixes loses five points.
// Check every such trade for a tempting shorter finish.
function alternative(s: OptimalSolution, k: number) {
  return {
    ...s,
    count8: s.count8 - 3 * k,
    count6: s.count6 + 4 * k,
    count0: s.count0 - k,
    maxScore: s.maxScore - 5 * k,
  };
}
export function category({ solution: s, initialDigits: d }: Puzzle) {
  if (s.count8 < 3 || !s.count0) return "single";
  const optimal = calculateMinimumTransfer(d, s);
  for (let k = 1; k <= s.count0 && 3 * k <= s.count8; k++)
    if (calculateMinimumTransfer(d, alternative(s, k)) < optimal)
      return "shortcut";
  return "choice";
}
export const sprintSize = (solved: number) =>
  solved < 10 ? 4 : solved < 20 ? 6 : 8;

export function curatedPuzzle(
  length: number,
  solved?: number,
  random = Math.random,
): Puzzle {
  const roll = random();
  let kind = roll < 0.2 ? "single" : roll < 0.7 ? "choice" : "shortcut";
  if (solved !== undefined && solved < 5)
    kind = roll < 0.5 ? "single" : "choice";
  else if (solved !== undefined && solved < 10)
    kind = roll < 0.5 ? "shortcut" : "choice";
  const options: OptimalSolution[] = [];
  for (let sum = length * 2; sum <= length * 8; sum += 2) {
    const s = calculateOptimalSolution(sum, length);
    if (s && (s.count8 < 3 || !s.count0) === (kind === "single"))
      options.push(s);
  }
  const minInvalidDigits = difficulties.get(length)!;
  let fallback: Puzzle | undefined;
  // Bounded sampling keeps rare categories from delaying a new game.
  for (let i = 0; i < 160; i++) {
    const solution = options[randomInt(0, options.length - 1, random)];
    const initialDigits = generateDigitsWithSum(solution.total, length, random);
    if (evaluateDigits(initialDigits).invalidCount < minInvalidDigits) continue;
    const puzzle = { solution, initialDigits };
    fallback ??= puzzle;
    if (category(puzzle) !== kind) continue;
    const moves = calculateMinimumTransfer(initialDigits, solution);
    if (
      solved !== undefined &&
      ((solved < 5 && moves > 3) ||
        (solved >= 5 && solved < 10 && moves < 3) ||
        (solved >= 15 && moves < 5))
    )
      continue;
    return puzzle;
  }
  return fallback ?? generatePuzzle({ length, minInvalidDigits }, random);
}
