import {
  Layers,
  CalendarDays,
  Timer,
  Route,
  Target,
  Check,
} from "lucide-react";
import { modes, type Mode, budget, dayKey } from "../game/modes";
import type { GameState } from "../game/reducer";
import { useText } from "../i18n";
import { StarStrip } from "./Rating";
import { bonusPerStar } from "../game/rating";
const icons = {
  classic: Layers,
  daily: CalendarDays,
  sprint: Timer,
  challenge: Route,
  efficiency: Target,
};
export function ModePicker({
  mode,
  choose,
}: {
  mode: Mode;
  choose: (mode: Mode) => void;
}) {
  const t = useText();
  return (
    <div className="modeList">
      {modes.map((m) => {
        const Icon = icons[m];
        return (
          <button key={m} aria-pressed={m === mode} onClick={() => choose(m)}>
            <Icon />
            <div>
              <b>{t.modes[m][0]}</b>

              <p>{t.modes[m][1]}</p>
            </div>
            {mode === m && <Check />}
          </button>
        );
      })}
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
          <b>{t.seconds(((g.lastStars - 1) * bonusPerStar) / 1000)}</b>
        </div>
      )}
    </>
  );
}
