import { freshSave, type SaveData } from "../game/reducer";
import { evaluateDigits } from "../game/evaluator";
import { difficulties } from "../game/generator";
import { calculateOptimalSolution } from "../game/solver";
import {
  blankRecords,
  canSubmit,
  dailyPuzzle,
  dayKey,
  modes,
} from "../game/modes";
import { decodePuzzle } from "../game/share";
import { repeatPlan, lockedCards } from "../game/repetition";
import { linked } from "../game/links";
import { deadline } from "../game/rating";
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
    // Older streaks counted top scores regardless of moves.
    s.starStreak ??= 0;
    s.bestStarStreak ??= 0;
    if (typeof settings.accessible !== "boolean") delete settings.accessible;
    for (const list of ["favorites", "recent"] as const) {
      data[list] = Array.isArray(data[list])
        ? data[list].filter((c) => typeof c === "string" && decodePuzzle(c))
        : [];
    }
    const r = data.records;
    r.repeat ??= 0;
    r.direction ??= 0;
    r.broken ??= 0;
    r.sprintScore ??= 0;
    g.runScore ??= 0;
    g.bonusMs ??= 0;
    g.lastStars ??= 0;
    if (
      ![g.runScore, g.bonusMs, g.lastStars, r.sprintScore].every(natural) ||
      g.lastStars > 3 ||
      g.bonusMs % 1000 ||
      (g.lastBonus !== undefined && !natural(g.lastBonus)) ||
      g.bonusMs > 8000 * g.solved
    )
      throw Error();
    if (
      !modes.includes(g.mode) ||
      ![
        r.repeat,
        r.direction,
        r.broken,
        r.challenge,
        r.efficiency,
        r.sprint,
        g.solved,
      ].every(natural) ||
      !r.daily ||
      typeof r.daily !== "object" ||
      Array.isArray(r.daily) ||
      !Object.values(r.daily).every((v) => natural(v.score) && natural(v.moves))
    )
      throw Error();
    if (!["en", "ko", "auto"].includes(settings.language))
      settings.language = "auto";
    const n = settings.defaultLength;
    if (
      (g.mode === "sprint" && n > 8) ||
      (g.dailyPractice !== undefined &&
        (typeof g.dailyPractice !== "boolean" || g.mode !== "daily")) ||
      (g.mode === "daily" && n !== 6) ||
      (g.mode === "daily" &&
        !g.dailyPractice &&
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
        s.starStreak,
        s.bestStarStreak,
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
      !Array.isArray(g.history) ||
      g.history.length !== g.moveCount ||
      (g.selectedIndex !== null &&
        (!natural(g.selectedIndex) || !g.digits[g.selectedIndex])) ||
      !(
        (g.status === "playing" && g.completedAt === null) ||
        (g.mode === "sprint" &&
          g.status === "expired" &&
          g.completedAt === deadline(g)) ||
        (g.mode !== "sprint" &&
          g.status === "completed" &&
          g.completedAt !== null &&
          natural(g.completedAt) &&
          canSubmit({ ...g, status: "playing" }))
      )
    )
      throw Error();
    // Expand saves made before one-unit moves, including undo snapshots.
    const legacy = "transferAmount" in g;
    const history: typeof g.history = [];
    if (
      g.mode === "repeat" &&
      (!repeatPlan(g.puzzle) ||
        (g.selectedIndex !== null && lockedCards(g)(g.selectedIndex)))
    )
      throw Error();
    const connected = linked(g);
    let prev = initialDigits;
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
      if (i) {
        const from = d.findIndex((v, j) => v < prev[j]),
          to = d.findIndex((v, j) => v > prev[j]);
        if (g.mode === "repeat") {
          const prior = g.history[i - 2]?.digits;
          if (prior && (prior[from] !== prev[from] || prior[to] !== prev[to]))
            throw Error();
        } else if (!connected(from, to)) throw Error();
        const amount = d[to] - prev[to];
        if (!legacy && amount !== 1) throw Error();
        for (let step = 0; step < amount; step++) {
          history.push({ digits: prev, moveCount: history.length });
          if (step + 1 < amount) {
            prev = [...prev];
            prev[from]--;
            prev[to]++;
          }
        }
      }
      if (
        legacy &&
        "transferredAmount" in snapshot &&
        snapshot.transferredAmount !== history.length
      )
        throw Error();
      prev = d;
    }
    if (legacy) {
      delete g.transferAmount;
      if ("transferredAmount" in g) delete g.transferredAmount;
      g.history = history;
      g.moveCount = history.length;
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
