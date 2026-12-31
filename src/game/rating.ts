import type { Puzzle } from "./generator";
import type { GameState } from "./reducer";
import { evaluateDigits } from "./evaluator";
import { lockedCards, repeatPlan } from "./repetition";
import { connections } from "./links";
import { duration, type Mode } from "./modes";
import { calculateMinimumTransfer } from "./efficiency";

export const bonusPerStar = (length: number) => length * 500;
export function deadline(g: GameState) {
  return g.startedAt + duration + g.bonusMs;
}
export function starsFor(g: GameState, minimum: number) {
  const { score, isValid } = evaluateDigits(g.digits);
  if (!isValid) return 0;
  if (score !== g.puzzle.solution.maxScore) return 1;
  return g.moveCount === minimum ? 3 : 2;
}

export function minimumMoves(p: Puzzle, mode: Mode) {
  return route(p, mode).cost;
}
export function nextHint(g: GameState) {
  if (g.mode === "repeat")
    return repeatPlan(g.puzzle, g.digits, lockedCards(g))?.[0];
  return route(g.puzzle, g.mode, g.digits).step;
}
type Step = [number, number];
function route(
  p: Puzzle,
  mode: Mode,
  initialDigits = p.initialDigits,
): { cost: number; step?: Step } {
  const { solution } = p;
  const lower = calculateMinimumTransfer(initialDigits, solution);
  if (!lower) return { cost: 0 };
  if (mode !== "challenge" && mode !== "broken" && mode !== "direction") {
    const rank = initialDigits
      .map((_, i) => i)
      .sort((a, b) => initialDigits[a] - initialDigits[b]);
    const diff = rank.map(
      (i, r) =>
        initialDigits[i] -
        (r < solution.count0
          ? 0
          : r < solution.count0 + solution.count6
            ? 6
            : 8),
    );
    return {
      cost: lower,
      step: [
        rank[diff.findIndex((x) => x > 0)],
        rank[diff.findIndex((x) => x < 0)],
      ],
    };
  }
  const connected = connections(mode, p.initialDigits);
  let step: Step | undefined;

  // Enumerate unique optimal target layouts. For each layout find the cheapest
  // integral flow between surpluses and deficits on the actual board edges.
  const n = initialDigits.length;
  const edges = initialDigits.map((_, i) =>
    initialDigits
      .map((_, j) => j)
      .filter((j) => connected(i, j) || connected(j, i)),
  );
  const balance = Array<number>(n);
  const flow = new Int16Array(n * n),
    dist = new Int16Array(n),
    parent = new Int16Array(n);
  let best = Infinity;
  function transport() {
    const excess = balance.slice();
    flow.fill(0);
    let cost = 0;
    for (;;) {
      const source = excess.findIndex((x) => x > 0);
      if (source < 0) return cost;
      // Sending back a unit on an occupied edge cancels its previous cost.
      // Shortest residual paths allow earlier assignments to be rerouted.
      dist.fill(1000);
      dist[source] = 0;
      const queue = [source];
      for (let k = 0; k < queue.length; k++) {
        const i = queue[k];
        for (const j of edges[i]) {
          // Reverse an existing flow even when the physical edge is one-way.
          if (!connected(i, j) && flow[i * n + j] >= 0) continue;
          const distance = dist[i] + (flow[i * n + j] < 0 ? -1 : 1);
          if (distance < dist[j]) {
            dist[j] = distance;
            parent[j] = i;
            queue.push(j);
          }
        }
      }
      let dest = -1;
      for (let i = 0; i < n; i++)
        if (excess[i] < 0 && (dest < 0 || dist[i] < dist[dest])) dest = i;
      let amount = Math.min(excess[source], -excess[dest]);
      for (let j = dest; j !== source; j = parent[j]) {
        const f = flow[parent[j] * n + j];
        if (f < 0) amount = Math.min(amount, -f);
      }
      for (let j = dest; j !== source; j = parent[j]) {
        flow[parent[j] * n + j] += amount;
        flow[j * n + parent[j]] -= amount;
      }
      cost += amount * dist[dest];
      excess[source] -= amount;
      excess[dest] += amount;
    }
  }
  const remaining = [solution.count0, solution.count6, solution.count8];
  const values = [0, 6, 8];
  const order = initialDigits.map((v) =>
    [0, 1, 2].sort((a, b) => Math.abs(values[a] - v) - Math.abs(values[b] - v)),
  );
  function visit(i: number, supply: number, demand: number) {
    if (best === lower || supply >= best || demand >= best) return;
    if (i === n) {
      const cost = transport();
      if (cost < best) {
        best = cost;
        // Execute any positive flow whose endpoints can send and receive now.
        const index = flow.findIndex(
          (amount, k) =>
            amount > 0 &&
            initialDigits[Math.floor(k / n)] > 0 &&
            initialDigits[k % n] < 9,
        );
        if (index >= 0) step = [Math.floor(index / n), index % n];
      }
      return;
    }
    for (const k of order[i]) {
      if (!remaining[k]) continue;
      const diff = initialDigits[i] - values[k];
      balance[i] = diff;
      remaining[k]--;
      visit(i + 1, supply + Math.max(0, diff), demand + Math.max(0, -diff));
      remaining[k]++;
    }
  }
  visit(0, 0, 0);
  return { cost: best, step };
}
