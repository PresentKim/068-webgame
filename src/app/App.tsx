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
  Lightbulb,
  Bookmark,
  History,
} from "lucide-react";
import { Share } from "../components/Share";
import { encodePuzzle, decodePuzzle } from "../game/share";
import { Board } from "../components/Board";
import { Welcome } from "../components/Welcome";
import { Modal } from "../components/Modal";
import {
  newGame,
  reducer,
  type GameState,
  type Settings as Preferences,
} from "../game/reducer";
import { difficulties } from "../game/generator";
import { evaluateDigits, points } from "../game/evaluator";

import { transferValue } from "../game/transfer";
import { load, persist } from "../storage/gameStorage";

import { type Mode, dayKey, canSubmit, columns } from "../game/modes";
import { starsFor, minimumMoves, deadline } from "../game/rating";
import { Rating } from "../components/Rating";
import { ModePicker, ModeInfo, ResumeButton } from "../components/Modes";
import { resolveLanguage, messages, TranslationContext } from "../i18n";

import { feedback } from "./feedback";
import { Home, LibraryPanel, CodeForm } from "../components/Home";
import { Diagram, Hint, Replay } from "../components/Review";
import { Install } from "../components/Install";
import { linked } from "../game/links";
const logo = document.querySelector<HTMLLinkElement>('link[rel="icon"]')!.href;

type DialogName =
  | ""
  | "code"
  | "library"
  | "hint"
  | "replay"
  | "countdown"
  | "share"
  | "shared"
  | "help"
  | "stats"
  | "settings"
  | "result"
  | "picker"
  | "size"
  | "newGame";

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
  const inProgress = s.gamesStarted > 0 && !done;
  const { score, isValid } = evaluateDigits(g.digits);
  const [welcome, setWelcome] = useState(true);
  const [codes] = useState(() =>
    new URLSearchParams(location.search).getAll("p"),
  );
  const [incoming, setIncoming] = useState(() =>
    codes.length === 1 ? decodePuzzle(codes[0]) : null,
  );
  const [modal, open] = useState<DialogName>(codes.length ? "shared" : "");
  const [pending, setPending] = useState({ length: n, mode: g.mode });
  const sprint = g.mode === "sprint";
  const daily = g.mode === "daily";
  const [countdown, setCountdown] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((deadline(g) - now) / 1000));
  const [error, warn] = useState<
    "" | "zero" | "neighbor" | "tooMuch" | "brokenPath" | "wrongDirection"
  >("");
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    setOffline(!persist(save));
  }, [save]);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.accessible = String(!!settings.accessible);
  }, [settings.theme, settings.accessible]);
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
        if (!welcome && countdown === null) open("result");
      }
    }
    update();
    const id = setInterval(update, 200);
    return () => clearInterval(id);
  }, [welcome, sprint, done, g.startedAt, g.bonusMs, countdown]);

  const [reset, setReset] = useState<GameState | null>(null);
  const code = encodePuzzle(g.mode, g.puzzle.initialDigits);
  const saved = save.favorites.includes(code);
  const toggle = (code: string) => dispatch({ type: "FAVORITE", code });
  const [queued, queue] = useState<GameState | null>(null);
  useEffect(() => {
    if (!reset) return;
    const timer = setTimeout(() => setReset(null), 5000);
    return () => clearTimeout(timer);
  }, [reset]);
  function launch(game: GameState) {
    window.scrollTo(0, 0);
    tick();
    setReset(null);
    setNow(game.startedAt);
    dispatch({ type: "NEW_GAME", game });
    setWelcome(false);
    warn("");
    open("");
  }
  useEffect(() => {
    if (countdown === null || !queued) return;
    const timer = setTimeout(
      () => {
        if (countdown > 0) setCountdown(countdown - 1);
        else {
          launch({ ...queued, startedAt: Date.now() });
          setCountdown(null);
          queue(null);
        }
      },
      countdown ? 1000 : 350,
    );
    return () => clearTimeout(timer);
  }, [countdown, queued]);
  function prepare(game: GameState) {
    if (game.mode === "sprint") {
      queue(game);
      setCountdown(3);
      open("countdown");
    } else launch(game);
  }
  function start(length: number, retry = false, mode: Mode = g.mode) {
    const practice = retry && g.dailyPractice;
    const game = newGame(
      length,
      retry && (!daily || practice) && !sprint ? g.puzzle : undefined,
      mode,
    );
    if (practice) game.dailyPractice = true;
    prepare(game);
  }
  function request(length: number, mode: Mode = g.mode) {
    if (
      mode === "sprint" ||
      (inProgress &&
        (welcome || modal === "picker" || g.moveCount || sprint || reset))
    ) {
      setPending({
        length: mode === "daily" ? 6 : mode === "sprint" ? 4 : length,
        mode,
      });
      open("newGame");
    } else start(length, false, mode);
  }
  function resume() {
    window.scrollTo(0, 0);
    setWelcome(false);
    open(done ? "result" : "");
  }
  function chooseCode(code: string) {
    setIncoming(decodePuzzle(code));
    open("shared");
  }
  function tile(index: number) {
    warn("");
    const from = g.selectedIndex;
    if (from === null || from === index) {
      if (!g.digits[index]) return warn("zero");
      dispatch({ type: "SELECT_DIGIT", index });
    } else {
      if (!linked(g)(from, index))
        return warn(
          g.mode === "direction"
            ? "wrongDirection"
            : g.mode === "broken"
              ? "brokenPath"
              : "neighbor",
        );
      const next = transferValue(g.digits, from, index);
      if (!next) return warn("tooMuch");
      setReset(null);
      dispatch({ type: "TRANSFER", index });
      feedback(
        settings,
        [from, index].some(
          (i) => !points.has(g.digits[i]) && points.has(next[i]),
        ),
      );
    }
  }
  function close() {
    setCountdown(null);
    queue(null);
    if (modal === "shared" && codes.length) {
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
    close();
    prepare(game);
  }
  const settingsAction = (changes: Partial<Preferences>) =>
    dispatch({ type: "SETTINGS", settings: changes });
  return (
    <TranslationContext.Provider value={t}>
      <header>
        <div className="row shell">
          <h1>
            <button
              disabled={welcome}
              title={t.home}
              onClick={() => {
                tick();
                setWelcome(true);
                warn("");
              }}
            >
              <img src={logo} alt="068" width="52" height="52" />
            </button>
          </h1>
          <nav>
            {!welcome && (
              <button
                aria-pressed={saved}
                title={saved ? t.remove : t.add}
                aria-label={saved ? t.remove : t.add}
                onClick={() => toggle(code)}
              >
                <Bookmark fill={saved ? "currentColor" : "none"} />
              </button>
            )}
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
      <main className={"shell" + (!welcome && n === 12 ? " compact" : "")}>
        {welcome ? (
          s.gamesStarted ? (
            <Home
              save={save}
              show={open}
              resume={resume}
              choose={(mode) => request(6, mode)}
            />
          ) : (
            <>
              <Welcome start={() => launch(newGame(6, g.puzzle))} />
              <button className="entryCode" onClick={() => open("code")}>
                {t.code}
              </button>
            </>
          )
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
            <div className={"actions" + (!done && isValid ? " ready" : "")}>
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
                disabled={done || !g.moveCount}
                onClick={() => {
                  warn("");
                  setReset(g);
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
                    if (!sprint || time < deadline(g))
                      feedback(
                        settings,
                        false,
                        starsFor(g, minimumMoves(g.puzzle, g.mode)),
                      );
                    setReset(null);
                    dispatch({
                      type: "SUBMIT",
                      now: time,
                      next: sprint
                        ? newGame(4, undefined, "sprint", time, g.solved + 1)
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
            {reset && !done && (
              <div className="undoReset" role="status">
                {t.resetMessage}
                <button
                  onClick={() => {
                    dispatch({ type: "RESTORE_RESET", game: reset });
                    setReset(null);
                    warn("");
                  }}
                >
                  {t.undoReset}
                </button>
              </div>
            )}
            <div className="extras">
              {!done && !sprint && (
                <button onClick={() => open("hint")}>
                  <Lightbulb />
                  {t.hint}
                </button>
              )}
              {g.moveCount > 0 && (
                <button onClick={() => open("replay")}>
                  <History />
                  {t.replay}
                </button>
              )}
              <button
                onClick={() => {
                  tick();
                  setWelcome(true);
                  warn("");
                }}
              >
                {t.home}
              </button>
            </div>
          </>
        )}
        {offline && <p role="alert">{t.offline}</p>}
      </main>
      {modal && (
        <Modal
          key={modal}
          title={
            modal === "result" && !sprint
              ? score === g.puzzle.solution.maxScore
                ? t.perfect
                : t.finished
              : t[modal]
          }
          close={close}
        >
          {modal === "code" && <CodeForm choose={chooseCode} />}
          {modal === "library" && (
            <LibraryPanel save={save} choose={chooseCode} toggle={toggle} />
          )}
          {modal === "hint" && <Hint game={g} />}
          {modal === "replay" && <Replay game={g} />}
          {modal === "countdown" && (
            <strong className="countdown" role="status">
              {countdown || t.go}
            </strong>
          )}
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
                <details className="boardPreview">
                  <summary>{t.preview}</summary>
                  <Diagram digits={incoming.puzzle.initialDigits} />
                </details>
                {inProgress && <p className="discard">{t.replaceSave}</p>}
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
            <>
              {inProgress && <ResumeButton game={g} resume={resume} />}
              <ModePicker mode={g.mode} choose={(mode) => request(n, mode)} />
            </>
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
                {t.accessible}
                <input
                  type="checkbox"
                  checked={!!settings.accessible}
                  onChange={(e) =>
                    settingsAction({ accessible: e.target.checked })
                  }
                />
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
              <Install />
            </>
          )}
          {modal === "stats" && (
            <>
              <p>
                {t.streak} · {s.starStreak} / {t.longest} · {s.bestStarStreak}
              </p>
              <p>{t.summary(s.gamesCompleted, s.perfectGames)}</p>
              <p>
                {t.playTime(
                  Math.floor(s.totalPlayTimeMs / 60000),
                  Math.floor(s.totalPlayTimeMs / 1000) % 60,
                )}
              </p>
              <h3>{t.records}</h3>
              <p>
                {modes.repeat[0]} · {t.solved(save.records.repeat)} /{" "}
                {modes.direction[0]} · {t.solved(save.records.direction)}
              </p>
              <p>{t.wins(save.records.challenge, save.records.efficiency)}</p>
              <p>
                {modes.broken[0]} · {t.solved(save.records.broken)}
              </p>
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
              {pending.mode === "sprint" && <p>{modes.sprint[1]}</p>}
              {inProgress && <p className="discard">{t.discard}</p>}
              <p>{t.confirm(modes[pending.mode][0], pending.length)}</p>
              <div className="row">
                <button onClick={close}>{t.cancel}</button>
                <button
                  className="primary"
                  onClick={() => start(pending.length, false, pending.mode)}
                >
                  {t.start}
                </button>
              </div>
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
            <>
              <div className="row">
                {g.moveCount > 0 && (
                  <button onClick={() => open("replay")}>
                    <History />
                    {t.replay}
                  </button>
                )}
                <button onClick={() => open("share")}>
                  <Share2 />
                  {t.share}
                </button>
              </div>
              <p className="streak">
                {t.streak} · {s.starStreak}
              </p>
            </>
          )}
        </Modal>
      )}
    </TranslationContext.Provider>
  );
}
