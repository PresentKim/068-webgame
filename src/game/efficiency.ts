import type { OptimalSolution } from "./solver";
import { evaluateDigits } from "./evaluator";
// Sorted matching minimizes absolute distance. Each unit moved covers two
// units of distance, regardless of how many units travel in one move.
export function calculateMinimumTransfer(
  digits: readonly number[],
  solution: OptimalSolution,
) {
  const { count0, count6, count8, total } = solution;
  if (
    digits.length !== count0 + count6 + count8 ||
    evaluateDigits(digits).total !== total
  )
    throw new RangeError("Incompatible target");
  return (
    [...digits]
      .sort((a, b) => a - b)
      .reduce(
        (sum, n, i) =>
          sum + Math.abs(n - (i < count0 ? 0 : i < count0 + count6 ? 6 : 8)),
        0,
      ) / 2
  );
}
