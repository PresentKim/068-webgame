import { freshSave, type SaveData } from "../game/reducer";
import { evaluateDigits } from "../game/evaluator";
import { difficulties } from "../game/generator";
import { calculateOptimalSolution } from "../game/solver";
import {
  adjacent,
  blankRecords,
  canSubmit,
  dailyPuzzle,
  dayKey,
  duration,
  modes,
} from "../game/modes";
export const key = "068:save:v1";
const natural = (n: number) => Number.isSafeInteger(n) && n >= 0;

// Treat persisted JSON as untrusted, including every undo target.
export function restore(raw: string | null): SaveData {
  try {
    const data: SaveData = JSON.parse(raw ?? "null");
    const { currentGame: g, settings, statistics: s } = data;
    // Saves from the original classic-only game have no mode or records.
    if (g.mode === undefined) {
      g.mode = "classic";
      g.solved = 0;
    }
    data.records ??= blankRecords();
    const r = data.records;
    if (
      !Object.hasOwn(modes, g.mode) ||
      ![r.challenge, r.efficiency, r.sprint, g.solved].every(natural) ||
      !r.daily ||
      typeof r.daily !== "object" ||
      Array.isArray(r.daily) ||
      !Object.values(r.daily).every((v) => natural(v.score) && natural(v.moves))
    )
      throw Error();
    const n = settings.defaultLength;
    if (
      (g.mode === "sprint" && n !== 4) ||
      (g.mode === "daily" &&
        dailyPuzzle(dayKey(g.startedAt)).initialDigits.join() !==
          g.puzzle.initialDigits.join())
    )
      throw Error();
    const { initialDigits, solution } = g.puzzle;
    const expected = calculateOptimalSolution(
      evaluateDigits(initialDigits).total,
      n,
    );
    if (
      data.schemaVersion !== 1 ||
      !difficulties.has(n) ||
      !Array.isArray(initialDigits) ||
      initialDigits.length !== n ||
      !expected?.maxScore ||
      evaluateDigits(initialDigits).invalidCount < 1 ||
      (Object.keys(expected) as (keyof typeof expected)[]).some(
        (k) => expected[k] !== solution[k],
      )
    )
      throw Error();
    if (
      !["light", "dark", "system"].includes(settings.theme) ||
      typeof settings.soundEnabled !== "boolean" ||
      typeof settings.vibrationEnabled !== "boolean" ||
      ![
        s.gamesStarted,
        s.gamesCompleted,
        s.perfectGames,
        s.totalScore,
        s.totalPlayTimeMs,
        s.currentStreak,
        s.longestStreak,
      ].every(natural) ||
      !s.bestScoreByLength ||
      typeof s.bestScoreByLength !== "object" ||
      Array.isArray(s.bestScoreByLength) ||
      !Object.entries(s.bestScoreByLength).every(
        ([k, v]) => difficulties.has(+k) && natural(v) && v <= 3 * Number(k),
      )
    )
      throw Error();
    if (
      typeof g.id !== "string" ||
      !g.id ||
      !natural(g.startedAt) ||
      ![1, 2, 3, "max"].includes(g.transferAmount) ||
      !Array.isArray(g.history) ||
      g.history.length !== g.moveCount ||
      (g.selectedIndex !== null &&
        (!natural(g.selectedIndex) || !g.digits[g.selectedIndex])) ||
      !(
        (g.status === "playing" && g.completedAt === null) ||
        (g.mode === "sprint" &&
          g.status === "expired" &&
          g.completedAt === g.startedAt + duration) ||
        (g.mode !== "sprint" &&
          g.status === "completed" &&
          g.completedAt !== null &&
          natural(g.completedAt) &&
          canSubmit({ ...g, status: "playing" }))
      )
    )
      throw Error();
    let prev = initialDigits,
      amount = 0;
    for (const [i, snapshot] of [...g.history, g].entries()) {
      const d = snapshot.digits;
      if (
        !Array.isArray(d) ||
        d.length !== n ||
        evaluateDigits(d).total !== expected.total ||
        snapshot.moveCount !== i ||
        d.filter((v, j) => v !== prev[j]).length !== (i ? 2 : 0)
      )
        throw Error();
      if (i && g.mode === "challenge") {
        const [a, b] = d.map((_, j) => j).filter((j) => d[j] !== prev[j]);
        if (!adjacent(n, a, b)) throw Error();
      }
      amount += d.reduce((sum, v, j) => sum + Math.max(0, v - prev[j]), 0);
      if (snapshot.transferredAmount !== amount) throw Error();
      prev = d;
    }
    return data;
  } catch {
    return freshSave();
  }
}
export function load() {
  try {
    return restore(localStorage.getItem(key));
  } catch {
    return freshSave();
  }
}
export function persist(save: SaveData) {
  try {
    localStorage.setItem(key, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
