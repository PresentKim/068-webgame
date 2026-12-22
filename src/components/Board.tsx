import {
  Trophy,
  Sigma,
  ArrowLeftRight,
  Hand,
  CheckCircle2,
} from "lucide-react";
import type { GameState } from "../game/reducer";
import { evaluateDigits, points } from "../game/evaluator";

import { transferValue } from "../game/transfer";
import { adjacent, columns, goalHint } from "../game/modes";
export function Board({
  game: g,
  error,
  onTile,
}: {
  game: GameState;
  error: string;
  onTile: (i: number) => void;
}) {
  const { digits, selectedIndex: from } = g;
  const { total, score, invalidCount, isValid } = evaluateDigits(digits);
  const max = g.puzzle.solution.maxScore;
  return (
    <>
      <section className="stats" aria-label="게임 정보">
        <div>
          <span>
            <Trophy />
            {score > max ? "잠정 점수" : "현재 점수"}
          </span>
          <strong>
            {score} <small>/ {max}</small>
          </strong>
          <progress
            aria-label="점수 진행률"
            value={Math.min(max, score)}
            max={max}
          />
        </div>
        <div>
          <span>
            <Sigma />
            숫자 총합
          </span>
          <strong>{total}</strong>
        </div>
        <div>
          <span>
            <ArrowLeftRight />
            이동 횟수
          </span>
          <strong>{g.moveCount}</strong>
        </div>
      </section>
      <section
        style={
          g.mode === "challenge"
            ? {
                gridTemplateColumns:
                  "repeat(" + columns(digits.length) + ",1fr)",
              }
            : undefined
        }
        className={
          "tiles n" + digits.length + (g.mode === "challenge" ? " grid" : "")
        }
        aria-label="숫자 보드"
      >
        {digits.map((d, i) => {
          const selected = i === from;
          const value = points.get(d);
          const label = selected
            ? "선택됨"
            : value === undefined
              ? "—"
              : value + "점";
          return (
            <button
              key={i}
              disabled={g.status !== "playing"}
              className={
                "tile d" +
                d +
                (g.mode === "challenge" &&
                from !== null &&
                adjacent(digits.length, from, i) &&
                transferValue(digits, from, i, g.transferAmount)
                  ? " neighbor"
                  : "")
              }
              aria-label={
                i +
                1 +
                "번째 숫자 " +
                d +
                ", " +
                (label === "—" ? "미완성" : label)
              }
              aria-pressed={selected}
              onClick={() => onTile(i)}
            >
              <b>{d}</b>
              <span>{label}</span>
            </button>
          );
        })}
      </section>
      <div className="guide">
        <span role="status" className={error ? "error" : ""}>
          {isValid && from === null ? <CheckCircle2 /> : <Hand />}
          {error ||
            goalHint(g) ||
            (isValid && from === null
              ? "완성했어요! 점수를 제출할 수 있어요."
              : from === null
                ? "값을 보낼 숫자를 선택하세요."
                : digits[from] + " 선택됨 · 받을 숫자를 선택하세요.")}
        </span>
        <span className="count" aria-live="polite">
          <CheckCircle2 /> {digits.length - invalidCount} / {digits.length} 완성
        </span>
      </div>
    </>
  );
}
