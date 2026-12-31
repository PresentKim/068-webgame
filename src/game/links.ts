import { lockedCards } from "./repetition";
import { columns, adjacent, type Mode } from "./modes";
import { shuffle } from "./random";
import type { GameState } from "./reducer";

// Seed a spanning tree from the immutable starting board. Links therefore
// survive moves, retries and sharing without adding bytes to the code.
export function connections(mode: Mode, initial: readonly number[]) {
  const n = initial.length;
  // Orient every 2x2 square in a cycle, reversing adjacent squares.
  // Shared edges agree and the whole board is strongly connected.
  if (mode === "direction") {
    const w = columns(n);
    const reverse = initial.reduce((sum, d, i) => sum + (i + 1) * d, 0) % 2;
    return (a: number, b: number) =>
      a >= 0 &&
      a < n &&
      b >= 0 &&
      b < n &&
      adjacent(n, a, b) &&
      (Math.floor(a / w) + (a % w) + reverse) % 2 ===
        (Math.abs(a - b) === 1 ? 0 : 1);
  }
  if (mode !== "broken")
    return (a: number, b: number) => mode !== "challenge" || adjacent(n, a, b);
  let seed = initial.reduce((s, x) => Math.imul(s ^ x, 16777619), 2166136261);
  const edges: [number, number][] = [];
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++) if (adjacent(n, a, b)) edges.push([a, b]);
  shuffle(
    edges,
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  );
  const groups = initial.map((_, i) => i),
    links = new Set<number>();
  for (const [a, b] of edges) {
    const old = groups[b];
    if (groups[a] === old) continue;
    for (let i = 0; i < n; i++) if (groups[i] === old) groups[i] = groups[a];
    links.add(a * n + b);
    links.add(b * n + a);
  }
  return (a: number, b: number) =>
    a >= 0 && a < n && b >= 0 && b < n && links.has(a * n + b);
}
export function linked(g: GameState) {
  if (g.mode === "repeat") {
    const locked = lockedCards(g);
    return (a: number, b: number) => !locked(a) && !locked(b);
  }
  return connections(g.mode, g.puzzle.initialDigits);
}
