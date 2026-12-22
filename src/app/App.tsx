import { useEffect, useReducer, useState, useRef } from "react";
import {
  ChartNoAxesColumn,
  Settings,
  CircleHelp,
  ChevronDown,
  Shuffle,
  Undo2,
  RotateCcw,
  Check,
  Layers,
  Share2,
} from "lucide-react";
import { Share } from "../components/Share";
import { decodePuzzle } from "../game/share";
import { Board } from "../components/Board";
import { Welcome } from "../components/Welcome";
import { Modal } from "../components/Modal";
import {
  newGame,
  reducer,
  type Settings as Preferences,
} from "../game/reducer";
import { difficulties } from "../game/generator";
import { evaluateDigits, points } from "../game/evaluator";

import { transferValue } from "../game/transfer";
import { load, persist } from "../storage/gameStorage";

import { type Mode, dayKey, adjacent, canSubmit, columns } from "../game/modes";
import { deadline } from "../game/rating";
import { Rating } from "../components/Rating";
import { ModePicker, ModeInfo } from "../components/Modes";
import { resolveLanguage, messages, TranslationContext } from "../i18n";

const logo = document.querySelector<HTMLLinkElement>('link[rel="icon"]')!.href;

type DialogName =
  | ""
  | "share"
  | "shared"
  | "help"
  | "stats"
  | "settings"
  | "result"
  | "picker"
  | "size"
  | "newGame";
let audio: AudioContext | undefined;
function feedback(settings: Preferences) {
  if (settings.vibrationEnabled) navigator.vibrate?.(20);
  if (settings.soundEnabled && window.AudioContext) {
    audio ??= new AudioContext();
    const tone = audio.createOscillator(),
      gain = audio.createGain();
    gain.gain.value = 0.09;
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.1);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.11);
  }
}
export default function App() {
  const [save, dispatch] = useReducer(reducer, undefined, load);
  const { currentGame: g, statistics: s, settings } = save;
  const lang = resolveLanguage(settings.language, navigator.language);
  const t = messages[lang];
  const modes = t.modes;
  const best =
    g.mode === "daily" && !g.dailyPractice
      ? save.records.daily[dayKey(g.startedAt)]
      : undefined;
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.title;
  }, [lang, t]);
  const n = g.digits.length,
    done = g.status !== "playing";
  const { score } = evaluateDigits(g.digits);
  const [welcome, setWelcome] = useState(true);
  const [codes] = useState(() =>
    new URLSearchParams(location.search).getAll("p"),
  );
  const [incoming] = useState(() =>
    codes.length === 1 ? decodePuzzle(codes[0]) : null,
  );
  const [modal, open] = useState<DialogName>(codes.length ? "shared" : "");
  const [pending, setPending] = useState({ length: n, mode: g.mode });
  const sprint = g.mode === "sprint";
  const daily = g.mode === "daily";
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((deadline(g) - now) / 1000));
  const [error, warn] = useState<"" | "zero" | "neighbor" | "tooMuch">("");
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    setOffline(!persist(save));
  }, [save]);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);
  const last = useRef(Date.now());
  function tick() {
    if (welcome) return;
    const now = Date.now();
    if (last.current && now > last.current)
      dispatch({ type: "TIME", ms: now - last.current });
    last.current = document.hidden ? 0 : now;
  }
  useEffect(() => {
    if (welcome || done) return;
    last.current = document.hidden ? 0 : Date.now();
    const timer = setInterval(tick, 10000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pagehide", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pagehide", tick);
    };
  }, [welcome, done, g.id]);
  useEffect(() => {
    if (!sprint || done) return;
    function update() {
      const time = Date.now();
      setNow(time);
      if (time >= deadline(g)) {
        tick();
        dispatch({ type: "EXPIRE", now: time });
        if (!welcome) open("result");
      }
    }
    update();
    const id = setInterval(update, 200);
    return () => clearInterval(id);
  }, [welcome, sprint, done, g.startedAt, g.bonusMs]);
  function beginClassic() {
    // Reuse the introductory puzzle only before the very first game.
    const puzzle = s.gamesStarted === 0 ? g.puzzle : undefined;
    dispatch({ type: "NEW_GAME", game: newGame(6, puzzle, "classic") });
    setWelcome(false);
  }
  function start(length: number, retry = false, mode: Mode = g.mode) {
    setNow(Date.now());
    tick();
    const practice = retry && g.dailyPractice;
    const game = newGame(
      length,
      retry && (!daily || practice) && !sprint ? g.puzzle : undefined,
      mode,
    );
    if (practice) game.dailyPractice = true;
    dispatch({ type: "NEW_GAME", game });
    warn("");
    open("");
  }
  function request(length: number, mode: Mode = g.mode) {
    if (!done && (g.moveCount || sprint)) {
      setPending({
        length: mode === "daily" ? 6 : mode === "sprint" ? 4 : length,
        mode,
      });
      open("newGame");
    } else start(length, false, mode);
  }
  function tile(index: number) {
    warn("");
    const from = g.selectedIndex;
    if (from === null || from === index) {
      if (!g.digits[index]) return warn("zero");
      dispatch({ type: "SELECT_DIGIT", index });
    } else {
      if (g.mode === "challenge" && !adjacent(n, from, index))
        return warn("neighbor");
      if (!transferValue(g.digits, from, index)) return warn("tooMuch");
      dispatch({ type: "TRANSFER", index });
      feedback(settings);
    }
  }
  function close() {
    if (modal === "shared") {
      const url = new URL(location.href);
      url.searchParams.delete("p");
      history.replaceState(history.state, "", url);
    }
    open("");
  }
  function startShared() {
    if (!incoming) return;
    const { mode, puzzle } = incoming;
    const game = newGame(puzzle.initialDigits.length, puzzle, mode);
    if (mode === "daily") game.dailyPractice = true;
    setNow(game.startedAt);
    dispatch({ type: "NEW_GAME", game });
    setWelcome(false);
    close();
  }
  const settingsAction = (changes: Partial<Preferences>) =>
    dispatch({ type: "SETTINGS", settings: changes });
  return (
    <TranslationContext.Provider value={t}>
      <header>
        <div className="row shell">
          <h1>
            <img src={logo} alt="068" width="52" height="52" />
          </h1>
          <nav>
            {!welcome && (
              <button
                aria-label={t.share}
                title={t.share}
                onClick={() => open("share")}
              >
                <Share2 />
              </button>
            )}
            {(
              [
                ["help", CircleHelp],
                ["stats", ChartNoAxesColumn],
                ["settings", Settings],
              ] as const
            ).map(([name, Icon]) => (
              <button
                key={name}
                aria-label={t[name]}
                onClick={() => {
                  if (name === "stats" && !done) tick();
                  open(name);
                }}
              >
                <Icon />
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="shell">
        {welcome ? (
          <Welcome
            start={beginClassic}
            savedLabel={
              s.gamesStarted
                ? (done ? t.previous : t.resume) + " · " + modes[g.mode][0]
                : undefined
            }
            resume={() => {
              setWelcome(false);
              if (done) open("result");
            }}
          />
        ) : (
          <>
            <div className="row toolbar">
              <div className="switches">
                <button
                  className="chooseMode"
                  onClick={() => open("picker")}
                  aria-label={t.picker + " · " + modes[g.mode][0]}
                >
                  <Layers />
                  {modes[g.mode][0]}
                  <ChevronDown />
                </button>
                <div className="cardCount">
                  {daily || sprint ? (
                    <span>{t.cards(n)}</span>
                  ) : (
                    <button
                      aria-haspopup="dialog"
                      aria-label={t.size + " · " + t.cards(n)}
                      onClick={() => open("size")}
                    >
                      {t.cards(n)} <ChevronDown />
                    </button>
                  )}
                </div>
              </div>
              <button onClick={() => request(n)}>
                <Shuffle /> {daily ? t.today : sprint ? t.restart : t.newGame}
              </button>
            </div>
            <ModeInfo g={g} seconds={done ? 0 : seconds} />
            <Board game={g} error={error ? t[error] : ""} onTile={tile} />
            <div className="actions">
              <button
                disabled={done || !g.history.length}
                onClick={() => {
                  warn("");
                  dispatch({ type: "UNDO" });
                }}
              >
                <Undo2 />
                {t.undo}
              </button>
              <button
                disabled={done}
                onClick={() => {
                  warn("");
                  dispatch({ type: "RESET" });
                }}
              >
                <RotateCcw />
                {t.reset}
              </button>
              <button
                className="primary"
                disabled={!done && !canSubmit(g)}
                onClick={() => {
                  if (!done) {
                    tick();
                    const time = Date.now();
                    dispatch({
                      type: "SUBMIT",
                      now: time,
                      next: sprint
                        ? newGame(4, undefined, "sprint", time)
                        : undefined,
                    });
                    warn("");
                    if (sprint && time < deadline(g)) return;
                  }
                  open("result");
                }}
              >
                <Check />
                {done ? t.view : t.submit}
              </button>
            </div>
          </>
        )}
        {offline && <p role="alert">{t.offline}</p>}
      </main>
      {modal && (
        <Modal
          title={
            modal === "result" && !sprint
              ? score === g.puzzle.solution.maxScore
                ? t.perfect
                : t.finished
              : t[modal]
          }
          close={close}
        >
          {modal === "shared" &&
            (incoming ? (
              <>
                <h3>
                  {modes[incoming.mode][0]} ·{" "}
                  {t.cards(incoming.puzzle.initialDigits.length)}
                </h3>
                <p>{modes[incoming.mode][1]}</p>
                {incoming.mode === "daily" && <p>{t.practice}</p>}
                {incoming.mode === "sprint" && <p>{t.shareSprint}</p>}
                {s.gamesStarted > 0 && !done && <p>{t.replaceSave}</p>}
                <button className="primary" onClick={startShared}>
                  {t.start}
                </button>
              </>
            ) : (
              <p role="alert">{t.badLink}</p>
            ))}
          {modal === "share" && <Share game={g} />}
          {modal === "size" && (
            <div className="modeList">
              {[...difficulties.keys()].map((count) => (
                <button
                  key={count}
                  aria-pressed={count === n}
                  onClick={() => (count === n ? close() : request(count))}
                >
                  <span
                    className="miniCards"
                    aria-hidden="true"
                    style={{
                      gridTemplateColumns: `repeat(${columns(count)}, 7px)`,
                    }}
                  >
                    {Array.from({ length: count }, (_, i) => (
                      <b key={i} />
                    ))}
                  </span>
                  {t.cards(count)}
                  {count === n && <Check aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
          {modal === "picker" && (
            <ModePicker mode={g.mode} choose={(mode) => request(n, mode)} />
          )}
          {modal === "help" && (
            <>
              <p>{t.instructions[0]}</p>
              <div className="legend">
                {[...points].map(([digit, value]) => (
                  <b key={digit} className={"d" + digit}>
                    {digit} · {t.points(value)}
                  </b>
                ))}
              </div>
              {t.instructions.slice(1).map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p>
                <b>{modes[g.mode][0]}</b> · {modes[g.mode][1]}
              </p>
            </>
          )}
          {modal === "settings" && (
            <>
              <label className="row">
                {t.language}
                <select
                  value={settings.language}
                  onChange={(e) =>
                    settingsAction({
                      language: e.target.value as Preferences["language"],
                    })
                  }
                >
                  <option value="auto">{t.auto}</option>
                  <option lang="en" value="en">
                    English
                  </option>
                  <option lang="ko" value="ko">
                    한국어
                  </option>
                </select>
              </label>
              <label className="row">
                {t.theme}
                <select
                  value={settings.theme}
                  onChange={(e) =>
                    settingsAction({
                      theme: e.target.value as Preferences["theme"],
                    })
                  }
                >
                  <option value="system">{t.system}</option>
                  <option value="light">{t.light}</option>
                  <option value="dark">{t.dark}</option>
                </select>
              </label>
              <label className="row">
                {t.sound}
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) =>
                    settingsAction({ soundEnabled: e.target.checked })
                  }
                />
              </label>
              <label className="row">
                {t.vibration}
                <input
                  type="checkbox"
                  checked={settings.vibrationEnabled}
                  onChange={(e) =>
                    settingsAction({ vibrationEnabled: e.target.checked })
                  }
                />
              </label>
            </>
          )}
          {modal === "stats" && (
            <>
              <p>{t.summary(s.gamesCompleted, s.perfectGames)}</p>
              <p>
                {t.playTime(
                  Math.floor(s.totalPlayTimeMs / 60000),
                  Math.floor(s.totalPlayTimeMs / 1000) % 60,
                )}
              </p>
              <h3>{t.records}</h3>
              <p>{t.wins(save.records.challenge, save.records.efficiency)}</p>
              <p>
                {t.other(
                  Object.keys(save.records.daily).length,
                  save.records.sprint,
                )}
              </p>
              <p>{t.highScore(save.records.sprintScore)}</p>
              <h3>{t.bestScores}</h3>
              {[...difficulties.keys()].map((k) => (
                <p key={k} className="row">
                  {t.cards(k)}{" "}
                  <b>
                    {s.bestScoreByLength[k] === undefined
                      ? "—"
                      : t.points(s.bestScoreByLength[k])}
                  </b>
                </p>
              ))}
            </>
          )}
          {modal === "newGame" && (
            <>
              <p>{t.confirm(modes[pending.mode][0], pending.length)}</p>
              <button
                className="primary"
                onClick={() => start(pending.length, false, pending.mode)}
              >
                {t.start}
              </button>
            </>
          )}
          {modal === "result" && sprint && (
            <>
              <h3>{t.timeUp}</h3>
              <strong>{t.points(g.runScore)}</strong>
              <p>
                {t.solved(g.solved)} · {t.totalBonus(g.bonusMs / 1000)}
              </p>
              <p>{t.highScore(save.records.sprintScore)}</p>
              <p>{t.bestSprint(save.records.sprint)}</p>
              <div className="row">
                <button onClick={() => open("picker")}>{t.change}</button>
                <button className="primary" onClick={() => start(n)}>
                  {t.retry}
                </button>
              </div>
            </>
          )}
          {modal === "result" && !sprint && (
            <>
              <Rating game={g} score={score} />
              {daily && best && (
                <p>
                  {dayKey(g.startedAt)} {t.best(best.score, best.moves)}
                </p>
              )}
              <div className="row">
                <button onClick={() => start(n, true)}>{t.retry}</button>
                <button
                  className="primary"
                  onClick={() => (daily ? open("picker") : start(n))}
                >
                  {daily ? t.change : t.newGame}
                </button>
              </div>
            </>
          )}
          {modal === "result" && (
            <button onClick={() => open("share")}>
              <Share2 />
              {t.share}
            </button>
          )}
        </Modal>
      )}
    </TranslationContext.Provider>
  );
}
