import { bonusPerStar, deadline, starsFor, minimumMoves } from "./rating";
import { evaluateDigits } from "./evaluator";
import { transferValue } from "./transfer";
import { generatePuzzle, difficulties, type Puzzle } from "./generator";

import {
  adjacent,
  blankRecords,
  canSubmit,
  dailyPuzzle,
  dayKey,
  type Mode,
  type Records,
} from "./modes";
export interface GameSnapshot {
  digits: number[];
  moveCount: number;
}
export interface GameState extends GameSnapshot {
  id: string;
  puzzle: Puzzle;
  selectedIndex: number | null;
  bonusMs: number;
  runScore: number;
  lastStars: number;
  history: GameSnapshot[];
  startedAt: number;
  completedAt: number | null;
  status: "playing" | "completed" | "expired";
  mode: Mode;
  solved: number;
  dailyPractice?: boolean;
}
export interface Settings {
  language: "auto" | "ko" | "en";
  theme: "system" | "light" | "dark";
  defaultLength: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}
export interface SaveData {
  schemaVersion: 1;
  records: Records;
  currentGame: GameState;
  settings: Settings;
  statistics: {
    gamesStarted: number;
    gamesCompleted: number;
    perfectGames: number;
    totalScore: number;
    totalPlayTimeMs: number;
    bestScoreByLength: Record<number, number>;
    currentStreak: number;
    longestStreak: number;
  };
}
export function newGame(
  length: number,
  retry?: Puzzle,
  mode: Mode = "classic",
  now = Date.now(),
): GameState {
  if (mode === "sprint") length = 4;
  const puzzle =
    retry ??
    (mode === "daily"
      ? dailyPuzzle(dayKey(now))
      : generatePuzzle({ length, minInvalidDigits: difficulties.get(length) }));
  return {
    id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2),
    puzzle,
    digits: puzzle.initialDigits,
    selectedIndex: null,
    bonusMs: 0,
    runScore: 0,
    lastStars: 0,
    history: [],
    moveCount: 0,
    startedAt: now,
    mode,
    solved: 0,
    completedAt: null,
    status: "playing",
  };
}
export function freshSave(): SaveData {
  // Let first-time players see both scoring tiles before the first move.
  let currentGame = newGame(6);
  for (
    let i = 0;
    i < 80 &&
    !(
      currentGame.digits.includes(8) &&
      currentGame.digits.includes(6) &&
      currentGame.digits.includes(0) &&
      currentGame.puzzle.solution.maxScore > 4
    );
    i++
  )
    currentGame = newGame(6);
  return {
    schemaVersion: 1,
    records: blankRecords(),
    currentGame,
    settings: {
      language: "auto",
      theme: "system",
      defaultLength: 6,
      soundEnabled: false,
      vibrationEnabled: false,
    },
    statistics: {
      gamesStarted: 0,
      gamesCompleted: 0,
      perfectGames: 0,
      totalScore: 0,
      totalPlayTimeMs: 0,
      bestScoreByLength: {},
      currentStreak: 0,
      longestStreak: 0,
    },
  };
}
export type Action =
  | { type: "NEW_GAME"; game: GameState }
  | { type: "SETTINGS"; settings: Partial<Omit<Settings, "defaultLength">> }
  | { type: "TIME"; ms: number }
  | { type: "SUBMIT"; now: number; next?: GameState }
  | { type: "EXPIRE"; now: number }
  | { type: "UNDO" | "RESET" }
  | { type: "SELECT_DIGIT" | "TRANSFER"; index: number };

export function reducer(save: SaveData, action: Action): SaveData {
  const { currentGame: g, statistics: s, settings } = save;
  const patch = (changes: Partial<GameState>): SaveData => ({
    ...save,
    currentGame: { ...g, ...changes },
  });
  if (action.type === "SETTINGS")
    return { ...save, settings: { ...settings, ...action.settings } };
  if (action.type === "NEW_GAME")
    return {
      ...save,
      currentGame: action.game,
      settings: { ...settings, defaultLength: action.game.digits.length },
      statistics: {
        ...s,
        gamesStarted: s.gamesStarted + 1,
        currentStreak: g.status === "completed" ? s.currentStreak : 0,
      },
    };
  if (g.status !== "playing") return save;
  if (
    action.type === "EXPIRE" ||
    (action.type === "SUBMIT" &&
      g.mode === "sprint" &&
      action.now >= deadline(g))
  ) {
    if (g.mode !== "sprint" || action.now < deadline(g)) return save;
    return patch({
      status: "expired",
      selectedIndex: null,
      completedAt: deadline(g),
    });
  }
  const { digits, moveCount, selectedIndex: from, history } = g;
  switch (action.type) {
    case "TIME":
      return {
        ...save,
        statistics: { ...s, totalPlayTimeMs: s.totalPlayTimeMs + action.ms },
      };
    case "SELECT_DIGIT":
      if (action.index === from) return patch({ selectedIndex: null });
      return digits[action.index] > 0
        ? patch({ selectedIndex: action.index })
        : save;
    case "TRANSFER": {
      if (
        from === null ||
        (g.mode === "challenge" && !adjacent(digits.length, from, action.index))
      )
        return save;
      const next = transferValue(digits, from, action.index);
      if (!next) return save;
      // Snapshots share immutable arrays. Only successful transfers enter history.
      return patch({
        digits: next,
        selectedIndex: next[from] ? from : null,
        moveCount: moveCount + 1,
        history: [...history, { digits, moveCount }],
      });
    }
    case "UNDO":
      return history.length
        ? patch({
            ...history[history.length - 1],
            history: history.slice(0, -1),
            selectedIndex: null,
          })
        : save;
    case "RESET":
      return patch({
        digits: g.puzzle.initialDigits,
        history: [],
        selectedIndex: null,
        moveCount: 0,
      });
    case "SUBMIT": {
      if (!canSubmit(g)) return save;
      const { score } = evaluateDigits(digits);
      const records = { ...save.records };
      const perfect = score === g.puzzle.solution.maxScore;
      let currentGame: GameState = {
        ...g,
        status: "completed",
        completedAt: action.now,
        selectedIndex: null,
      };
      if (g.mode === "sprint") {
        if (action.next?.mode !== "sprint") return save;
        const stars = starsFor(g, minimumMoves(g.puzzle, g.mode));
        currentGame = {
          ...action.next,
          lastStars: stars,
          bonusMs: g.bonusMs + (stars - 1) * bonusPerStar,
          runScore: g.runScore + score,
          startedAt: g.startedAt,
          solved: g.solved + 1,
        };
        records.sprintScore = Math.max(
          records.sprintScore,
          currentGame.runScore,
        );
        records.sprint = Math.max(records.sprint, currentGame.solved);
      } else if (g.mode === "daily" && !g.dailyPractice) {
        const day = dayKey(g.startedAt);
        const best = records.daily[day];
        if (
          !best ||
          score > best.score ||
          (score === best.score && moveCount < best.moves)
        )
          records.daily = {
            ...records.daily,
            [day]: { score, moves: moveCount },
          };
      } else if (g.mode === "challenge" && perfect) records.challenge++;
      else if (
        g.mode === "efficiency" &&
        starsFor(g, minimumMoves(g.puzzle, g.mode)) === 3
      )
        records.efficiency++;
      const currentStreak = perfect ? s.currentStreak + 1 : 0;
      return {
        ...save,
        currentGame,
        records,
        statistics: {
          ...s,
          gamesStarted: s.gamesStarted + Number(g.mode === "sprint"),
          gamesCompleted: s.gamesCompleted + 1,
          perfectGames: s.perfectGames + Number(perfect),
          currentStreak,
          longestStreak: Math.max(currentStreak, s.longestStreak),
          totalScore: s.totalScore + score,
          bestScoreByLength: {
            ...s.bestScoreByLength,
            [digits.length]: Math.max(
              score,
              s.bestScoreByLength[digits.length] ?? 0,
            ),
          },
        },
      };
    }
  }
}
