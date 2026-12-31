import { useState, useEffect, useMemo } from "react";
import { SkipBack, SkipForward, Play, Pause, ArrowRight } from "lucide-react";
import { useText } from "../i18n";
import { columns } from "../game/modes";
import type { GameState } from "../game/reducer";
import { evaluateDigits } from "../game/evaluator";
import { nextHint } from "../game/rating";

function Diagram({
  game: g,
  digits,
  from,
  to,
}: {
  game: GameState;
  digits: number[];
  from?: number;
  to?: number;
}) {
  return (
    <div
      className="diagram"
      style={{
        gridTemplateColumns: "repeat(" + columns(g.digits.length) + ",1fr)",
      }}
    >
      {digits.map((x, i) => (
        <b
          key={i}
          className={
            "d" + x + (i === from ? " origin" : i === to ? " target" : "")
          }
        >
          {x}
        </b>
      ))}
    </div>
  );
}
export function Hint({ game: g }: { game: GameState }) {
  const t = useText(),
    [reveal, set] = useState(false);
  const step = useMemo(() => nextHint(g), [g]);
  if (!step)
    return (
      <p>
        {evaluateDigits(g.digits).score === g.puzzle.solution.maxScore &&
        evaluateDigits(g.digits).isValid
          ? t.ready
          : t.undoHint}
      </p>
    );
  const [a, b] = step;
  return (
    <>
      <Diagram
        game={g}
        digits={g.digits}
        from={a}
        to={reveal ? b : undefined}
      />
      <p>{reveal ? t.destination : t.source}</p>
      {reveal ? (
        <span className="routeText">
          {t.tile(a + 1, g.digits[a])}
          <ArrowRight />
          {t.tile(b + 1, g.digits[b])}
        </span>
      ) : (
        <>
          <p>{t.tile(a + 1, g.digits[a])}</p>
          <button className="primary" onClick={() => set(true)}>
            {t.reveal}
          </button>
        </>
      )}
    </>
  );
}
export function Replay({ game: g }: { game: GameState }) {
  const t = useText(),
    [i, set] = useState(0),
    [playing, play] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (i === g.moveCount) {
      play(false);
      return;
    }
    const id = setTimeout(() => set(i + 1), 650);
    return () => clearTimeout(id);
  }, [i, playing, g.moveCount]);
  const digits = g.history[i]?.digits ?? g.digits;
  const prev = g.history[i - 1]?.digits ?? digits;
  const a = digits.findIndex((v, k) => v < prev[k]),
    b = digits.findIndex((v, k) => v > prev[k]);
  return (
    <>
      <Diagram game={g} digits={digits} from={a} to={b} />
      <div className="row">
        {t.moves} {i} / {g.moveCount}
        {i > 0 && (
          <span>
            #{a + 1}
            <ArrowRight size={16} />#{b + 1}
          </span>
        )}
      </div>
      <div className="row replay">
        <button
          disabled={!i}
          aria-label={t.back}
          onClick={() => {
            play(false);
            set(i - 1);
          }}
        >
          <SkipBack />
        </button>
        <button
          className="primary"
          onClick={() => {
            if (i === g.moveCount) set(0);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? t.pause : t.autoPlay}
        </button>
        <button
          disabled={i === g.moveCount}
          aria-label={t.next}
          onClick={() => {
            play(false);
            set(i + 1);
          }}
        >
          <SkipForward />
        </button>
      </div>
    </>
  );
}
