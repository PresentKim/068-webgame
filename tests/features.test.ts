import { it, expect } from "vitest";
import {
  nextHint,
  minimumMoves,
  starsFor,
  bonusPerStar,
} from "../src/game/rating";
import { freshSave, newGame, reducer } from "../src/game/reducer";
import { linked } from "../src/game/links";
import { curatedPuzzle, category } from "../src/game/curation";
import { difficulties } from "../src/game/generator";
import { restore } from "../src/storage/gameStorage";
import { decodePuzzle } from "../src/game/share";
import { evaluateDigits } from "../src/game/evaluator";

it("balances three classes without sacrificing solvability or difficulty", () => {
  let seed = 68;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const [n, k] of difficulties) {
    const counts = { single: 0, choice: 0, shortcut: 0 };
    for (let i = 0; i < 500; i++) {
      const p = curatedPuzzle(n, undefined, random);
      expect(
        evaluateDigits(p.initialDigits).invalidCount,
      ).toBeGreaterThanOrEqual(k);
      counts[category(p)]++;
    }
    expect(counts.single).toBeGreaterThan(65);
    expect(counts.single).toBeLessThan(135);
    expect(counts.shortcut).toBeGreaterThan(100);
    expect(counts.choice).toBeGreaterThan(200);
  }
});
it("keeps a connected tree and follows hints to a three-star solution", () => {
  for (const mode of [
    "classic",
    "challenge",
    "broken",
    "direction",
    "repeat",
  ] as const)
    for (const n of difficulties.keys()) {
      let save = reducer(freshSave(), {
        type: "NEW_GAME",
        game: newGame(n, undefined, mode),
      });
      const g = save.currentGame,
        can = linked(g);
      if (mode === "broken") {
        const seen = new Set([0]);
        let edges = 0;
        for (const a of seen)
          for (let b = 0; b < n; b++)
            if (can(a, b)) {
              edges++;
              seen.add(b);
            }
        expect(seen.size).toBe(n);
        expect(edges).toBe(2 * (n - 1));
      }
      const moves = minimumMoves(g.puzzle, mode);
      for (let i = 0; i < moves; i++) {
        const [a, b] = nextHint(save.currentGame)!;
        expect(linked(save.currentGame)(a, b)).toBe(true);
        if (save.currentGame.selectedIndex !== a)
          save = reducer(save, { type: "SELECT_DIGIT", index: a });
        save = reducer(save, { type: "TRANSFER", index: b });
      }
      expect(starsFor(save.currentGame, moves)).toBe(3);
      expect(restore(JSON.stringify(save))).toEqual(save);
    }
});
it("rejects broken links, even when the cards are adjacent", () => {
  const g = newGame(12, decodePuzzle("PCAAx2o")!.puzzle, "broken");
  const ok = linked(g);
  for (let a = 0; a < 12; a++)
    for (const b of [a + 1, a + 3, a - 1, a - 3]) {
      if (b >= 0 && b < 12 && !ok(a, b) && g.digits[a] && g.digits[b] < 9) {
        const s = { ...freshSave(), currentGame: { ...g, selectedIndex: a } };
        expect(reducer(s, { type: "TRANSFER", index: b })).toBe(s);
        return;
      }
    }
  throw Error("Expected a gap");
});
it("grows timed boards, carries size bonuses and restores at both boundaries", () => {
  let s = reducer(freshSave(), {
    type: "NEW_GAME",
    game: newGame(4, undefined, "sprint"),
  });
  for (let i = 0; i <= 20; i++) {
    const g = s.currentGame;
    const size = i < 10 ? 4 : i < 20 ? 6 : 8;
    expect(g.digits.length).toBe(size);
    const { count8, count0, count6 } = g.puzzle.solution;
    g.digits = [
      ...Array(count8).fill(8),
      ...Array(count0).fill(0),
      ...Array(count6).fill(6),
    ];
    g.moveCount = minimumMoves(g.puzzle, g.mode);
    s = reducer(s, {
      type: "SUBMIT",
      now: g.startedAt + 100,
      next: newGame(4, undefined, "sprint", Date.now(), i + 1),
    });
    expect(s.currentGame.lastBonus).toBe(2 * bonusPerStar(size));
    expect(restore(JSON.stringify(s))).toEqual(s);
    expect(s.statistics.starStreak).toBe(i + 1);
  }
});
it("keeps initial state, user preferences and local records when adding the library", () => {
  const save = freshSave();
  save.settings.soundEnabled = true;
  save.statistics.longestStreak = 12;
  const old = JSON.stringify(save, (k, v) =>
    [
      "recent",
      "favorites",
      "starStreak",
      "bestStarStreak",
      "repeat",
      "direction",
      "broken",
    ].includes(k)
      ? undefined
      : v,
  );
  expect(restore(old)).toEqual(save);
});
