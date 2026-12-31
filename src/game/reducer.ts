import { bonusPerStar, deadline, starsFor, minimumMoves } from "./rating";
import { evaluateDigits } from "./evaluator";
import { transferValue } from "./transfer";
import { curatedPuzzle, sprintSize } from "./curation";
import { lockedCards, repeatPuzzle } from "./repetition";
import { linked } from "./links";
import { encodePuzzle } from "./share";
import { type Puzzle } from "./generator";

import {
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
  lastBonus?: number;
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
  accessible?: boolean;
  vibrationEnabled: boolean;
}
export interface SaveData {
  schemaVersion: 1;
  records: Records;
  favorites: string[];
  recent: string[];
  currentGame: GameState;
  settings: Settings;
  statistics: {
    gamesStarted: number;
    gamesCompleted: number;
    perfectGames: number;
    totalScore: number;
    totalPlayTimeMs: number;
    bestScoreByLength: Record<number, number>;
    starStreak: number;
    bestStarStreak: number;
    currentStreak: number;
    longestStreak: number;
  };
}
export function newGame(
  length: number,
  retry?: Puzzle,
  mode: Mode = "classic",
  now = Date.now(),
  solved = 0,
): GameState {
  if (mode === "sprint") length = sprintSize(solved);
  const puzzle =
    retry ??
    (mode === "daily"
      ? dailyPuzzle(dayKey(now))
      : mode === "repeat"
        ? repeatPuzzle(length)
        : curatedPuzzle(length, mode === "sprint" ? solved : undefined));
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
    favorites: [],
    recent: [],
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
      starStreak: 0,
      bestStarStreak: 0,
      currentStreak: 0,
      longestStreak: 0,
    },
  };
}
export type Action =
  | { type: "FAVORITE"; code: string }
  | { type: "RESTORE_RESET"; game: GameState }
  | { type: "NEW_GAME"; game: GameState }
  | { type: "SETTINGS"; settings: Partial<Omit<Settings, "defaultLength">> }
  | { type: "TIME"; ms: number }
  | { type: "SUBMIT"; now: number; next?: GameState }
  | { type: "EXPIRE"; now: number }
  | { type: "UNDO" | "RESET" }
  | { type: "SELECT_DIGIT" | "TRANSFER"; index: number };

function remember(codes: string[], g: GameState) {
  const code = encodePuzzle(g.mode, g.puzzle.initialDigits);
  return [code, ...codes.filter((x) => x !== code)].slice(0, 20);
}
export function reducer(save: SaveData, action: Action): SaveData {
  const { currentGame: g, statistics: s, settings } = save;
  const patch = (changes: Partial<GameState>): SaveData => ({
    ...save,
    currentGame: { ...g, ...changes },
  });
  if (action.type === "FAVORITE") {
    const favorites = save.favorites.includes(action.code)
      ? save.favorites.filter((c) => c !== action.code)
      : [action.code, ...save.favorites];
    return { ...save, favorites };
  }
  if (action.type === "SETTINGS")
    return { ...save, settings: { ...settings, ...action.settings } };
  if (action.type === "NEW_GAME")
    return {
      ...save,
      currentGame: action.game,
      recent: remember(save.recent, action.game),
      settings: { ...settings, defaultLength: action.game.digits.length },
      statistics: {
        ...s,
        gamesStarted: s.gamesStarted + 1,
        starStreak:
          g.status === "completed" || (g.status === "expired" && g.solved)
            ? s.starStreak
            : 0,
        currentStreak:
          g.status === "completed" || (g.status === "expired" && g.solved)
            ? s.currentStreak
            : 0,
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
    case "RESTORE_RESET":
      return action.game.id === g.id && !g.moveCount
        ? { ...save, currentGame: action.game }
        : save;
    case "TIME":
      return {
        ...save,
        statistics: { ...s, totalPlayTimeMs: s.totalPlayTimeMs + action.ms },
      };
    case "SELECT_DIGIT":
      if (action.index === from) return patch({ selectedIndex: null });
      return !lockedCards(g)(action.index) && digits[action.index] > 0
        ? patch({ selectedIndex: action.index })
        : save;
    case "TRANSFER": {
      if (from === null || !linked(g)(from, action.index)) return save;
      const next = transferValue(digits, from, action.index);
      if (!next) return save;
      // Snapshots share immutable arrays. Only successful transfers enter history.
      return patch({
        digits: next,
        selectedIndex:
          g.mode !== "repeat" && next[from] && !evaluateDigits(next).isValid
            ? from
            : null,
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
      const stars = perfect ? starsFor(g, minimumMoves(g.puzzle, g.mode)) : 1;
      let currentGame: GameState = {
        ...g,
        status: "completed",
        completedAt: action.now,
        selectedIndex: null,
      };
      if (g.mode === "sprint") {
        if (action.next?.mode !== "sprint") return save;
        const lastBonus = (stars - 1) * bonusPerStar(digits.length);
        currentGame = {
          ...action.next,
          lastStars: stars,
          lastBonus,
          bonusMs: g.bonusMs + lastBonus,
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
        (g.mode === "broken" ||
          g.mode === "direction" ||
          g.mode === "repeat") &&
        perfect
      )
        records[g.mode]++;
      else if (g.mode === "efficiency" && stars === 3) records.efficiency++;
      const starStreak = stars === 3 ? s.starStreak + 1 : 0;
      const currentStreak = perfect ? s.currentStreak + 1 : 0;
      return {
        ...save,
        currentGame,
        recent:
          g.mode === "sprint"
            ? remember(save.recent, currentGame)
            : save.recent,
        settings: { ...settings, defaultLength: currentGame.digits.length },
        records,
        statistics: {
          ...s,
          gamesStarted: s.gamesStarted + Number(g.mode === "sprint"),
          gamesCompleted: s.gamesCompleted + 1,
          perfectGames: s.perfectGames + Number(perfect),
          starStreak,
          bestStarStreak: Math.max(s.bestStarStreak, starStreak),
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
