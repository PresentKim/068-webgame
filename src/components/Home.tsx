import {
  CalendarDays,
  ChevronRight,
  Flame,
  Hash,
  Library,
  Play,
  Shuffle,
  Bookmark,
  Check,
} from "lucide-react";
import { useState } from "react";
import { useText } from "../i18n";
import { dayKey } from "../game/modes";
import { decodePuzzle } from "../game/share";
import type { SaveData } from "../game/reducer";

type Panel = "library" | "code";
export function Home({
  save,
  show,
  resume,
  start,
  daily,
}: {
  save: SaveData;
  show: (name: Panel) => void;
  resume: () => void;
  start: () => void;
  daily: () => void;
}) {
  const t = useText();
  const g = save.currentGame;
  const day = dayKey(Date.now()),
    record = save.records.daily[day];
  return (
    <section className="home">
      <div className="row">
        <h2>{t.home}</h2>
        <span className="streak">
          <Flame size={18} />
          {t.streak} · {save.statistics.starStreak}
        </span>
      </div>
      <button className="dailyPanel" onClick={daily}>
        <CalendarDays />
        <div>
          <small>{day}</small>
          {t.todayPuzzle}
          {record && <small>{t.best(record.score, record.moves)}</small>}
        </div>
        {record ? <Check /> : <ChevronRight />}
      </button>
      <button className="resume" onClick={resume}>
        <Play />
        <div>
          {g.status === "playing" ? t.resume : t.previous}
          <small>
            {t.modes[g.mode][0]} · {t.cards(g.digits.length)} · {t.moves}{" "}
            {g.moveCount}
          </small>
        </div>
        <ChevronRight />
      </button>
      <button className="primary" onClick={start}>
        <Shuffle size={19} />
        {t.play}
      </button>
      <div className="homeTools">
        <button onClick={() => show("library")}>
          <Library />
          {t.library}
        </button>
        <button onClick={() => show("code")}>
          <Hash />
          {t.code}
        </button>
      </div>
    </section>
  );
}
export function LibraryPanel({
  save,
  choose,
  toggle,
}: {
  save: SaveData;
  choose: (code: string) => void;
  toggle: (code: string) => void;
}) {
  const t = useText();
  const [tab, setTab] = useState<"recent" | "favorites">("recent");
  return (
    <>
      <div className="row tabs">
        {(["recent", "favorites"] as const).map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
          >
            {t[name]}
          </button>
        ))}
      </div>
      {!save[tab].length && <p>{t.empty}</p>}
      {save[tab].map((c) => {
        const { mode, puzzle } = decodePuzzle(c)!;
        const saved = save.favorites.includes(c);
        return (
          <div className="libraryRow" key={c}>
            <button onClick={() => choose(c)}>
              <div>
                {t.modes[mode][0]} · {t.cards(puzzle.initialDigits.length)}
                <small>{c}</small>
              </div>
            </button>
            <button
              aria-label={saved ? t.remove : t.add}
              aria-pressed={saved}
              onClick={() => toggle(c)}
            >
              <Bookmark fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
        );
      })}
    </>
  );
}
export function CodeForm({ choose }: { choose: (code: string) => void }) {
  const t = useText();
  const [error, fail] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const code = String(new FormData(e.currentTarget).get("code")).trim();
        if (decodePuzzle(code)) choose(code);
        else fail(true);
      }}
    >
      <input
        className="codeInput"
        name="code"
        aria-label={t.code}
        autoFocus
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="PCAAx2o"
        onChange={() => fail(false)}
      />
      {error && (
        <p className="error" role="alert">
          {t.badCode}
        </p>
      )}
      <button className="primary">{t.next}</button>
    </form>
  );
}
