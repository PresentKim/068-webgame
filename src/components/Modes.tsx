import {
  Layers,
  Play,
  ChevronRight,
  Trophy,
  LockKeyhole,
  Compass,
  CalendarDays,
  Timer,
  Route,
  Unlink,
  Target,
  Check,
} from "lucide-react";
import { type Mode, type Records, budget, dayKey } from "../game/modes";
import type { GameState } from "../game/reducer";
import { useText } from "../i18n";
import { StarStrip } from "./Rating";
import { bonusPerStar } from "../game/rating";
const icons = {
  classic: Layers,
  daily: CalendarDays,
  sprint: Timer,
  challenge: Route,
  repeat: LockKeyhole,
  direction: Compass,
  broken: Unlink,
  efficiency: Target,
};
export function ResumeButton({
  game: g,
  resume,
}: {
  game: GameState;
  resume: () => void;
}) {
  const t = useText();
  const active = g.status === "playing";
  return (
    <div className="resumeArea">
      <button
        className={"resume" + (active ? " primary" : "")}
        onClick={resume}
      >
        {active ? <Play fill="currentColor" /> : <Trophy />}
        <div>
          {active ? t.resume : t.previous}
          <small>
            {t.modes[g.mode][0]} · {t.cards(g.digits.length)} · {t.moves}{" "}
            {g.moveCount}
          </small>
        </div>
        <ChevronRight />
      </button>
      {active && <p>{t.modeWarning}</p>}
    </div>
  );
}
export function ModePicker({
  mode,
  daily,
  choose,
}: {
  mode?: Mode;
  daily?: Records["daily"];
  choose: (mode: Mode) => void;
}) {
  const t = useText();
  const today = dayKey(Date.now());
  const best = daily?.[today];
  return (
    <div className="modeList">
      {(
        [
          ["classic"],
          ["challenge", "repeat", "direction", "broken"],
          ["daily", "efficiency", "sprint"],
        ] as const
      ).map((group, i) => (
        <section className="modeGroup" key={group[0]}>
          {i > 0 && <h3>{i === 1 ? t.challenges : t.moreModes}</h3>}
          {group.map((m) => {
            const Icon = icons[m];
            return (
              <button
                key={m}
                aria-pressed={mode ? m === mode : undefined}
                onClick={() => choose(m)}
              >
                <Icon />
                <div>
                  <b>{t.modes[m][0]}</b>

                  <p>
                    {m === "daily" && daily
                      ? today +
                        " · " +
                        (best ? t.best(best.score, best.moves) : t.todayPuzzle)
                      : t.modes[m][1]}
                  </p>
                </div>
                {mode === m && <Check />}
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}
export function ModeInfo({ g, seconds }: { g: GameState; seconds: number }) {
  const t = useText();
  if (g.mode === "classic") return null;
  const Icon = icons[g.mode];
  const day = dayKey(g.startedAt);
  return (
    <>
      <div
        className={
          "mission " + (g.mode === "sprint" && seconds <= 10 ? "urgent" : "")
        }
      >
        <Icon />
        {g.dailyPractice ? (
          t.practice
        ) : g.mode === "daily" ? (
          <>
            {day} <b>{day === dayKey(Date.now()) ? t.todayPuzzle : t.past}</b>
          </>
        ) : g.mode === "repeat" ? (
          t.repeatRule
        ) : g.mode === "direction" ? (
          t.directionRule
        ) : g.mode === "broken" ? (
          t.links
        ) : g.mode === "challenge" ? (
          <>{t.neighbors}</>
        ) : g.mode === "efficiency" ? (
          <>
            {t.moveGoal}
            <b>{budget(g)}</b>
          </>
        ) : (
          <>
            <time>
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </time>
            <b>
              {t.points(g.runScore)} · {t.solved(g.solved)}
            </b>
          </>
        )}
      </div>
      {g.mode === "sprint" && g.lastStars > 0 && (
        <div role="status" className="bonus" key={g.id}>
          <span>{t.lastRound}</span>
          <StarStrip count={g.lastStars} />
          <b>
            {t.seconds(
              (g.lastBonus ?? (g.lastStars - 1) * bonusPerStar(4)) / 1000,
            )}
          </b>
        </div>
      )}
    </>
  );
}
