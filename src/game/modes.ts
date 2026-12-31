import { generatePuzzle, type Puzzle } from "./generator";
import { calculateMinimumTransfer } from "./efficiency";
import { evaluateDigits } from "./evaluator";
import type { GameState } from "./reducer";

export const modes = [
  "classic",
  "challenge",
  "repeat",
  "direction",
  "broken",
  "daily",
  "efficiency",
  "sprint",
] as const;
export type Mode = (typeof modes)[number];
export const duration = 90000;
export const dayKey = (now: number) =>
  new Date(now + 9 * 3600000).toISOString().slice(0, 10);
// A local seed keeps unrelated random draws from changing the daily sequence.
export function dailyPuzzle(day: string): Puzzle {
  let seed = Number(day.replaceAll("-", ""));
  // Spread neighboring date values before the first draw.
  seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  return generatePuzzle({ length: 6, minInvalidDigits: 4 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
}
export const columns = (n: number) => (n === 12 ? 3 : n / 2);
// This connected grid allows any redistribution via unit transfers. Relay
// through full cells by moving out first, and empty cells by moving in first.
export function adjacent(n: number, a: number, b: number) {
  const w = columns(n);
  return (
    Math.abs(a - b) === w ||
    (Math.abs(a - b) === 1 && Math.floor(a / w) === Math.floor(b / w))
  );
}
export const budget = (g: GameState) =>
  calculateMinimumTransfer(g.puzzle.initialDigits, g.puzzle.solution);
export function canSubmit(g: GameState) {
  return g.status === "playing" && evaluateDigits(g.digits).isValid;
}
export function goalHint(g: GameState) {
  if (g.status !== "playing") return "ended";
  if (g.mode === "efficiency" && g.moveCount > budget(g)) return "overBudget";
  return "";
}
export interface Records {
  repeat: number;
  direction: number;
  broken: number;
  challenge: number;
  efficiency: number;
  sprint: number;
  sprintScore: number;
  daily: Record<string, { score: number; moves: number }>;
}
export const blankRecords = (): Records => ({
  repeat: 0,
  direction: 0,
  broken: 0,
  challenge: 0,
  efficiency: 0,
  sprint: 0,
  sprintScore: 0,
  daily: {},
});
