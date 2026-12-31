import { useLayoutEffect, useRef } from "react";
import {
  Trophy,
  LockKeyhole,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Sigma,
  ArrowLeftRight,
  Hand,
  CheckCircle2,
} from "lucide-react";
import type { GameState } from "../game/reducer";
import { evaluateDigits, points } from "../game/evaluator";

import { transferValue } from "../game/transfer";
import { lockedCards } from "../game/repetition";
import { linked } from "../game/links";
import { columns, goalHint } from "../game/modes";
import { useText } from "../i18n";
export function Board({
  game: g,
  error,
  onTile,
}: {
  game: GameState;
  error: string;
  onTile: (i: number) => void;
}) {
  const t = useText(),
    hint = goalHint(g);
  const { digits, selectedIndex: from } = g;
  const { total, score, invalidCount, isValid } = evaluateDigits(digits);
  const connected = linked(g);
  const locked = lockedCards(g);
  const directed = g.mode === "direction";
  const restricted = directed || g.mode === "challenge" || g.mode === "broken";
  const stuck =
    g.mode === "repeat" &&
    !isValid &&
    !digits.some(
      (d, a) =>
        d > 0 &&
        !locked(a) &&
        digits.some((x, b) => a !== b && x < 9 && !locked(b)),
    );
  const w = columns(digits.length);
  const board = useRef<HTMLElement>(null);
  const previous = useRef(digits);

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = digits;
    // Only a successful transfer pushes the previous board onto the undo stack.
    const moved = g.history.at(-1)?.digits === before;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    board.current?.querySelectorAll(".face").forEach((face, i) => {
      if (moved && digits[i] === before[i]) return;
      // Restart the transfer effects without interrupting selection rotation.
      for (const animation of face.getAnimations({ subtree: true })) {
        if (animation.id.startsWith("transfer-")) animation.cancel();
      }
      if (!moved || reduced) return;
      const sending = digits[i] < before[i];
      face.animate(
        [
          { scale: 1 },
          { scale: sending ? 0.88 : 1.1, offset: 0.35 },
          { scale: sending ? 1.025 : 0.975, offset: 0.72 },
          { scale: 1 },
        ],
        { id: "transfer-bounce", duration: 270, easing: "ease-out" },
      );
      // Move both numbers on a single track so the old digit exits as the new one enters.
      const track = face.querySelector("b")!;
      track.dataset.previous = String(before[i]);
      track.dataset.direction = sending ? "down" : "up";
      track.animate(
        [
          { transform: sending ? "translateY(-100%)" : "translateY(100%)" },
          { transform: "translateY(0)" },
        ],
        {
          id: "transfer-slide",
          duration: 220,
          easing: "cubic-bezier(.25,.1,.25,1)",
        },
      );
    });
  }, [digits, g.history]);

  return (
    <>
      <section className="stats" aria-label={t.info}>
        <div>
          <span>
            <Trophy />
            {t.score}
          </span>
          <strong>{score}</strong>
        </div>
        <div>
          <span>
            <Sigma />
            {t.sum}
          </span>
          <strong>{total}</strong>
        </div>
        <div>
          <span>
            <ArrowLeftRight />
            {t.moves}
          </span>
          <strong>{g.moveCount}</strong>
        </div>
      </section>
      <section
        ref={board}
        style={{
          gridTemplateColumns: `repeat(${columns(digits.length)}, 1fr)`,
        }}
        className={
          "tiles n" +
          digits.length +
          (isValid && g.status === "playing" ? " finished" : "")
        }
        aria-label={t.board}
      >
        {digits.map((d, i) => {
          const selected = i === from;
          const value = points.get(d);
          const label = locked(i)
            ? t.locked
            : selected
              ? t.selected
              : value === undefined
                ? "—"
                : t.points(value);
          return (
            <button
              key={i}
              disabled={g.status !== "playing" || locked(i)}
              className={
                (locked(i) ? "tile locked d" : "tile d") +
                d +
                (restricted &&
                from !== null &&
                connected(from, i) &&
                transferValue(digits, from, i)
                  ? " neighbor"
                  : "")
              }
              aria-label={
                t.tile(i + 1, d) + ", " + (label === "—" ? t.incomplete : label)
              }
              aria-pressed={selected}
              onClick={() => onTile(i)}
            >
              {restricted &&
                [1, w].map((delta) => {
                  const j = i + delta;
                  if (
                    j >= digits.length ||
                    (!connected(i, j) && !connected(j, i))
                  )
                    return null;
                  if (directed) {
                    const forward = connected(i, j);
                    const Arrow =
                      delta === 1
                        ? forward
                          ? ArrowRight
                          : ArrowLeft
                        : forward
                          ? ArrowDown
                          : ArrowUp;
                    return (
                      <Arrow
                        key={delta}
                        aria-hidden
                        className={
                          "edgeArrow " +
                          (delta === 1 ? "across" : "down") +
                          (from === (forward ? i : j) ? " active" : "")
                        }
                      />
                    );
                  }
                  return (
                    <i
                      key={delta}
                      aria-hidden
                      className={
                        "wire " +
                        (delta === 1 ? "across" : "down") +
                        ((from === i && digits[j] < 9) ||
                        (from === j && digits[i] < 9)
                          ? " live"
                          : "")
                      }
                    />
                  );
                })}
              <span
                className="face"
                style={{
                  animationDelay:
                    isValid && !selected ? i * 30 + "ms" : undefined,
                }}
              >
                <span aria-hidden="true" className="digit-window">
                  <b>{d}</b>
                </span>
                <span className="caption">
                  {locked(i) && <LockKeyhole />}
                  {label}
                </span>
              </span>
            </button>
          );
        })}
      </section>
      <div
        className="segments"
        role="progressbar"
        aria-label={t.progress}
        aria-valuenow={digits.length - invalidCount}
        aria-valuemin={0}
        aria-valuemax={digits.length}
      >
        {digits.map((_, i) => (
          <i
            key={i}
            className={i < digits.length - invalidCount ? "filled" : ""}
          />
        ))}
      </div>
      <div className="guide">
        <span role="status" className={error ? "error" : ""}>
          {isValid && from === null ? <CheckCircle2 /> : <Hand />}
          {error ||
            (stuck && t.stuck) ||
            (hint && (hint === "ended" || !isValid) && t[hint]) ||
            (isValid && from === null
              ? t.ready
              : from === null
                ? t.send
                : t.receive(digits[from]))}
        </span>
        <span className="count" aria-live="polite">
          <CheckCircle2 /> {digits.length - invalidCount} / {digits.length}{" "}
          {t.complete}
        </span>
      </div>
    </>
  );
}
