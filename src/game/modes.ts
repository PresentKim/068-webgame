import { generatePuzzle, type Puzzle } from "./generator";
import { calculateMinimumTransfer } from "./efficiency";
import { evaluateDigits } from "./evaluator";
import type { GameState } from "./reducer";

export const modes = {
  classic: ["클래식", "제한 없이 최고 점수를 노려보세요."],
  challenge: [
    "도전",
    "상하좌우로 붙어 있는 숫자끼리만 옮겨 최대 점수를 만드세요.",
  ],
  daily: ["데일리", "매일 한국 시간 자정에 모두에게 같은 6자리 문제가 열려요."],
  efficiency: ["효율성", "가장 적은 양을 옮겨 최대 점수를 만드세요."],
  sprint: [
    "타임 어택",
    "90초 동안 4자리 문제를 최대한 많이 푸세요. 선택 즉시 시작해요.",
  ],
} as const;
export type Mode = keyof typeof modes;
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
  const { isValid, score } = evaluateDigits(g.digits);
  if (!isValid || g.status !== "playing") return false;
  if (g.mode === "efficiency" && g.transferredAmount !== budget(g))
    return false;
  return (
    !["challenge", "efficiency"].includes(g.mode) ||
    score === g.puzzle.solution.maxScore
  );
}
export function goalHint(g: GameState) {
  if (g.status !== "playing") return "게임이 끝났어요.";
  if (
    g.mode === "efficiency" &&
    g.transferredAmount +
      calculateMinimumTransfer(g.digits, g.puzzle.solution) >
      budget(g)
  )
    return "최소 이전량을 넘겨요. 되돌려 보세요.";
  if (evaluateDigits(g.digits).isValid && !canSubmit(g))
    return "최대 점수까지 더 높여 보세요.";
  return "";
}
export interface Records {
  challenge: number;
  efficiency: number;
  sprint: number;
  daily: Record<string, { score: number; moves: number }>;
}
export const blankRecords = (): Records => ({
  challenge: 0,
  efficiency: 0,
  sprint: 0,
  daily: {},
});
