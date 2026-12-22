import {
  Layers,
  CalendarDays,
  Timer,
  Route,
  Target,
  Check,
} from "lucide-react";
import { modes, type Mode, type Records, budget, dayKey } from "../game/modes";
import type { GameState } from "../game/reducer";
const icons = {
  classic: Layers,
  daily: CalendarDays,
  sprint: Timer,
  challenge: Route,
  efficiency: Target,
};
export function ModePicker({
  mode,
  records,
  choose,
}: {
  mode: Mode;
  records: Records;
  choose: (mode: Mode) => void;
}) {
  const today = records.daily[dayKey(Date.now())];
  return (
    <div className="modeList">
      {(Object.keys(modes) as Mode[]).map((m) => {
        const Icon = icons[m];
        return (
          <button key={m} aria-pressed={m === mode} onClick={() => choose(m)}>
            <Icon />
            <div>
              <b>{modes[m][0]}</b>
              {m === "daily" && today && <em>오늘 {today.score}점</em>}
              <p>{modes[m][1]}</p>
            </div>
            {mode === m && <Check />}
          </button>
        );
      })}
    </div>
  );
}
export function ModeInfo({
  g,
  records,
  seconds,
}: {
  g: GameState;
  records: Records;
  seconds: number;
}) {
  if (g.mode === "classic") return null;
  const Icon = icons[g.mode];
  const day = dayKey(g.startedAt);
  const best = records.daily[day];
  return (
    <div
      className={
        "mission " + (g.mode === "sprint" && seconds <= 10 ? "urgent" : "")
      }
    >
      <Icon />
      {g.mode === "daily" ? (
        <>
          {day}{" "}
          <b>
            {best
              ? "최고 " + best.score + "점 · " + best.moves + "회"
              : day === dayKey(Date.now())
                ? "오늘의 퍼즐"
                : "지난 퍼즐"}
          </b>
        </>
      ) : g.mode === "challenge" ? (
        <>
          상하좌우로만 이동<b>목표 {g.puzzle.solution.maxScore}점</b>
        </>
      ) : g.mode === "efficiency" ? (
        <>
          목표 {g.puzzle.solution.maxScore}점
          <b>
            이전량 {g.transferredAmount} / {budget(g)}
          </b>
        </>
      ) : (
        <>
          <time>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </time>
          <b>{g.solved}문제 해결</b>
        </>
      )}
    </div>
  );
}
