import { Flame, Hash, Library, Bookmark } from "lucide-react";
import { useState } from "react";
import { useText } from "../i18n";
import { decodePuzzle } from "../game/share";
import type { SaveData } from "../game/reducer";
import type { Mode } from "../game/modes";
import { ModePicker, ResumeButton } from "./Modes";

export function Home({
  save,
  show,
  resume,
  choose,
}: {
  save: SaveData;
  show: (name: "code" | "library") => void;
  resume: () => void;
  choose: (mode: Mode) => void;
}) {
  const t = useText();
  const g = save.currentGame;
  return (
    <section className="home">
      <div className="row">
        <h2>{t.picker}</h2>
        <span className="streak">
          <Flame size={18} />
          {t.streak} · {save.statistics.starStreak}
        </span>
      </div>
      <ResumeButton game={g} resume={resume} />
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
      <ModePicker choose={choose} daily={save.records.daily} />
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
