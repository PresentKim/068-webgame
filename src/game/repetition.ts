import { curatedPuzzle } from "./curation";
import type { Puzzle } from "./generator";
import type { GameState } from "./reducer";
import { calculateOptimalSolution } from "./solver";
import { shuffle } from "./random";

export function lockedCards(g: GameState) {
  const previous = g.history.at(-1)?.digits;
  return (i: number) =>
    g.mode === "repeat" && !!previous && previous[i] !== g.digits[i];
}

// Pair the largest remaining surplus with the largest deficit outside
// the locked pair. Recompute the sorted matching after each unit so the
// same next step is available to hints, including after a refresh.
export function repeatStep(
  p: Puzzle,
  digits: number[],
  locked: (i: number) => boolean,
) {
  const { count0, count6 } = p.solution;
  const rank = digits.map((_, i) => i).sort((a, b) => digits[a] - digits[b]);
  let from = -1,
    to = -1,
    high = 0,
    low = 0;
  rank.forEach((i, k) => {
    if (locked(i)) return;
    const diff = digits[i] - (k < count0 ? 0 : k < count0 + count6 ? 6 : 8);
    if (diff > high) {
      high = diff;
      from = i;
    }
    if (diff < low) {
      low = diff;
      to = i;
    }
  });
  return from < 0 || to < 0 ? undefined : ([from, to] as [number, number]);
}

// Admit only boards with a witness reaching the unrestricted lower bound.
// Each scheduled move reduces the matched distance by exactly two.
export function repeatPlan(
  p: Puzzle,
  initial = p.initialDigits,
  locked: (i: number) => boolean = () => false,
) {
  const digits = [...initial];
  const plan: [number, number][] = [];
  for (let i = 0; i <= 9 * digits.length; i++) {
    const step = repeatStep(p, digits, locked);
    if (!step) {
      const { count0, count6, count8 } = p.solution;
      return [count0, count6, count8].every(
        (n, k) => digits.filter((d) => d === [0, 6, 8][k]).length === n,
      )
        ? plan
        : null;
    }
    const [a, b] = step;
    digits[a]--;
    digits[b]++;
    plan.push(step);
    locked = (j) => j === a || j === b;
  }
  return null;
}
export function repeatPuzzle(n: number): Puzzle {
  for (let i = 0; i < 48; i++) {
    const puzzle = curatedPuzzle(n);
    if ((repeatPlan(puzzle)?.length ?? 0) >= 2) return puzzle;
  }
  // Disjoint 9-to-7 pairs are always legal and finish at all eights.
  return {
    initialDigits: shuffle(
      Array.from({ length: n }, (_, i) => (i % 2 ? 7 : 9)),
    ),
    solution: calculateOptimalSolution(8 * n, n)!,
  };
}
