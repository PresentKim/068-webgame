import { Star, LockKeyhole } from "lucide-react";
import { useMemo } from "react";
import type { GameState } from "../game/reducer";
import { minimumMoves, starsFor } from "../game/rating";
import { useText } from "../i18n";
export function StarStrip({
  count,
  values,
}: {
  count: number;
  values?: [null, string, string];
}) {
  const t = useText();
  return (
    <div
      className={values ? "stars large" : "stars"}
      role="img"
      aria-label={
        t.stars(count) +
        (values
          ? " · " +
            t.criteria
              .map((label, i) => (values[i] ? label + " " + values[i] : label))
              .join(", ")
          : "")
      }
    >
      {t.criteria.map((text, i) => (
        <span key={i} className={i < count ? "earned" : ""} title={text}>
          {values && i === 2 && count === 1 ? (
            <LockKeyhole className="slot" aria-hidden />
          ) : (
            <Star className="slot" aria-hidden />
          )}
          {i < count && (
            <Star className="award" fill="currentColor" aria-hidden />
          )}
          {values && text}
          {values?.[i] && <small>{values[i]}</small>}
        </span>
      ))}
    </div>
  );
}
export function Rating({ game, score }: { game: GameState; score: number }) {
  const minimum = useMemo(
    () => minimumMoves(game.puzzle, game.mode),
    [game.puzzle, game.mode],
  );
  return (
    <StarStrip
      count={starsFor(game, minimum)}
      values={[
        null,
        score + "/" + game.puzzle.solution.maxScore,
        score === game.puzzle.solution.maxScore
          ? game.moveCount + "/" + minimum
          : "—",
      ]}
    />
  );
}
