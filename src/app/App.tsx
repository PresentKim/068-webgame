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
  SlidersHorizontal,
} from "lucide-react";
import { Board } from "../components/Board";
import { Modal } from "../components/Modal";
import {
  newGame,
  reducer,
  type Settings as Preferences,
} from "../game/reducer";
import { difficulties } from "../game/generator";
import { evaluateDigits } from "../game/evaluator";

import { transferValue } from "../game/transfer";
import { load, persist } from "../storage/gameStorage";

import {
  modes,
  type Mode,
  dayKey,
  duration,
  budget,
  adjacent,
  canSubmit,
} from "../game/modes";
import { ModePicker, ModeInfo } from "../components/Modes";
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
  const n = g.digits.length,
    done = g.status !== "playing";
  const { score } = evaluateDigits(g.digits);
  const [modal, open] = useState(done ? "결과" : "");
  const [pending, setPending] = useState({ length: n, mode: g.mode });
  const sprint = g.mode === "sprint";
  const daily = g.mode === "daily";
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((g.startedAt + duration - now) / 1000));
  const [error, warn] = useState("");
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    setOffline(!persist(save));
  }, [save]);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);
  const last = useRef(Date.now());
  function tick() {
    const now = Date.now();
    if (last.current && now > last.current)
      dispatch({ type: "TIME", ms: now - last.current });
    last.current = document.hidden ? 0 : now;
  }
  useEffect(() => {
    if (done) return;
    last.current = document.hidden ? 0 : Date.now();
    const timer = setInterval(tick, 10000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pagehide", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pagehide", tick);
    };
  }, [done, g.id]);
  useEffect(() => {
    if (!sprint || done) return;
    function update() {
      const time = Date.now();
      setNow(time);
      if (time >= g.startedAt + duration) {
        tick();
        dispatch({ type: "EXPIRE", now: time });
        open("결과");
      }
    }
    update();
    const id = setInterval(update, 200);
    return () => clearInterval(id);
  }, [sprint, done, g.startedAt]);
  function start(length: number, retry = false, mode: Mode = g.mode) {
    setNow(Date.now());
    tick();
    dispatch({
      type: "NEW_GAME",
      game: newGame(
        length,
        retry && !daily && !sprint ? g.puzzle : undefined,
        mode,
      ),
    });
    warn("");
    open("");
  }
  function request(length: number, mode: Mode = g.mode) {
    if (!done && (g.moveCount || sprint)) {
      setPending({
        length: mode === "daily" ? 6 : mode === "sprint" ? 4 : length,
        mode,
      });
      open("새 게임");
    } else start(length, false, mode);
  }
  function tile(index: number) {
    warn("");
    const from = g.selectedIndex;
    if (from === null || from === index) {
      if (!g.digits[index]) return warn("0은 값을 보낼 수 없어요.");
      dispatch({ type: "SELECT_DIGIT", index });
    } else {
      if (g.mode === "challenge" && !adjacent(n, from, index))
        return warn("상하좌우로 붙은 숫자만 받을 수 있어요.");
      if (!transferValue(g.digits, from, index, g.transferAmount))
        return warn("이전량이 너무 커요. 다른 숫자나 양을 선택하세요.");
      dispatch({ type: "TRANSFER", index });
      feedback(settings);
    }
  }
  const close = () => open("");
  const settingsAction = (changes: Partial<Preferences>) =>
    dispatch({ type: "SETTINGS", settings: changes });
  return (
    <>
      <header>
        <div className="row shell">
          <h1 aria-label="068">
            <i>0</i>
            <i>6</i>
            <i>8</i>
          </h1>
          <nav>
            {(
              [
                ["도움말", CircleHelp],
                ["통계", ChartNoAxesColumn],
                ["설정", Settings],
              ] as const
            ).map(([name, Icon]) => (
              <button
                key={name}
                aria-label={name}
                onClick={() => {
                  if (name === "통계" && !done) tick();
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
        <div className="row toolbar">
          <div className="switches">
            <button
              className="chooseMode"
              onClick={() => open("게임 모드")}
              aria-label={"게임 모드 · " + modes[g.mode][0]}
            >
              <Layers />
              {modes[g.mode][0]}
              <ChevronDown />
            </button>
            <label className="mode">
              <span>{n}자리</span>
              {!daily && !sprint && (
                <>
                  <ChevronDown />
                  <select
                    aria-label="자리수"
                    value={n}
                    onChange={(e) => request(Number(e.target.value))}
                  >
                    {[...difficulties.keys()].map((k) => (
                      <option key={k} value={k}>
                        {k}자리
                      </option>
                    ))}
                  </select>
                </>
              )}
            </label>
          </div>
          <button onClick={() => request(n)}>
            <Shuffle /> {daily ? "오늘 문제" : sprint ? "재시작" : "새 게임"}
          </button>
        </div>
        <ModeInfo g={g} records={save.records} seconds={done ? 0 : seconds} />
        <Board game={g} error={error} onTile={tile} />
        <div className="row transfer">
          <span>
            <SlidersHorizontal />
            이전량
          </span>
          <div className="options" role="group" aria-label="이전량">
            {([1, 2, 3, "max"] as const).map((amount) => (
              <button
                key={amount}
                disabled={done}
                aria-pressed={g.transferAmount === amount}
                onClick={() => {
                  warn("");
                  dispatch({ type: "SET_TRANSFER_AMOUNT", amount });
                }}
              >
                {amount === "max" ? "MAX" : amount}
              </button>
            ))}
          </div>
        </div>
        <div className="actions">
          <button
            disabled={done || !g.history.length}
            onClick={() => {
              warn("");
              dispatch({ type: "UNDO" });
            }}
          >
            <Undo2 />
            되돌리기
          </button>
          <button
            disabled={done}
            onClick={() => {
              warn("");
              dispatch({ type: "RESET" });
            }}
          >
            <RotateCcw />
            초기화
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
                if (sprint && time < g.startedAt + duration) return;
              }
              open("결과");
            }}
          >
            <Check />
            {done ? "결과 보기" : "제출"}
          </button>
        </div>
        {offline && (
          <p role="alert">이 브라우저에서 진행 상황을 저장할 수 없어요.</p>
        )}
      </main>
      {modal && (
        <Modal title={modal} close={close}>
          {modal === "게임 모드" && (
            <ModePicker
              mode={g.mode}
              records={save.records}
              choose={(mode) => request(n, mode)}
            />
          )}
          {modal === "도움말" && (
            <>
              <p>
                모든 숫자를 <b>0, 6, 8</b>로 만들어 최대 점수에 도전하세요.
              </p>
              <div className="legend">
                <b className="d0">0 · 0점</b>
                <b className="d6">6 · 1점</b>
                <b className="d8">8 · 3점</b>
              </div>
              <p>
                보낼 숫자를 누른 뒤 받을 숫자를 누르세요. 예를 들어 7에서 5로
                1을 보내면 둘 다 6이 돼요. 선택한 숫자를 다시 누르면 선택이
                풀려요.
              </p>
              <p>
                숫자는 0~9 사이에서만 바뀌어요. MAX는 한 번에 가능한 만큼
                보내요. 완성된 숫자도 계속 바꿀 수 있어요.
              </p>
              <p>
                점수 오른쪽은 완성 가능한 최대 점수예요. 미완성 상태에서는 잠정
                점수가 이를 넘을 수도 있어요.
              </p>
              <p>
                도전과 효율성은 최대 점수가 필요해요. 다른 모드는 모든 숫자가
                완성되면 제출할 수 있어요.
              </p>
              <p>
                <b>{modes[g.mode][0]}</b> · {modes[g.mode][1]}
              </p>
            </>
          )}
          {modal === "설정" && (
            <>
              <label className="row">
                화면 테마
                <select
                  value={settings.theme}
                  onChange={(e) =>
                    settingsAction({
                      theme: e.target.value as Preferences["theme"],
                    })
                  }
                >
                  <option value="system">시스템</option>
                  <option value="light">라이트</option>
                  <option value="dark">다크</option>
                </select>
              </label>
              <label className="row">
                효과음
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) =>
                    settingsAction({ soundEnabled: e.target.checked })
                  }
                />
              </label>
              <label className="row">
                진동 (지원 기기)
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
          {modal === "통계" && (
            <>
              <p>
                완료 {s.gamesCompleted}회 · 최대 점수 달성 {s.perfectGames}회
              </p>
              <p>
                누적 플레이 시간 {Math.floor(s.totalPlayTimeMs / 60000)}분{" "}
                {Math.floor(s.totalPlayTimeMs / 1000) % 60}초
              </p>
              <h3>모드별 기록</h3>
              <p>
                도전 성공 {save.records.challenge}회 · 효율성 성공{" "}
                {save.records.efficiency}회
              </p>
              <p>
                데일리 완료 {Object.keys(save.records.daily).length}일 · 타임
                어택 최고 {save.records.sprint}문제
              </p>
              <h3>자리수별 최고 점수</h3>
              {[...difficulties.keys()].map((k) => (
                <p key={k} className="row">
                  {k}자리 <b>{s.bestScoreByLength[k] ?? "—"}점</b>
                </p>
              ))}
            </>
          )}
          {modal === "새 게임" && (
            <>
              <p>
                진행 중인 문제를 종료하고 {modes[pending.mode][0]}{" "}
                {pending.length}자리 게임을 시작할까요?
              </p>
              <button
                className="primary"
                onClick={() => start(pending.length, false, pending.mode)}
              >
                시작하기
              </button>
            </>
          )}
          {modal === "결과" && sprint && (
            <>
              <h3>시간 종료!</h3>
              <strong>{g.solved}문제 해결</strong>
              <p>최고 기록 {save.records.sprint}문제</p>
              <div className="row">
                <button onClick={() => open("게임 모드")}>모드 변경</button>
                <button className="primary" onClick={() => start(n)}>
                  다시 도전
                </button>
              </div>
            </>
          )}
          {modal === "결과" && !sprint && (
            <>
              <h3>
                {score === g.puzzle.solution.maxScore
                  ? "최대 점수 달성!"
                  : "퍼즐 완성!"}
              </h3>
              <strong>
                {score} / {g.puzzle.solution.maxScore}점
              </strong>
              <p>
                이동 {g.moveCount}회 · 누적 이전량 {g.transferredAmount}
              </p>
              {g.mode !== "challenge" && (
                <p>최대 점수에 필요한 최소 이전량은 {budget(g)}입니다.</p>
              )}
              {daily && (
                <p>
                  {dayKey(g.startedAt)} 최고 기록 ·{" "}
                  {save.records.daily[dayKey(g.startedAt)]?.score}점 /{" "}
                  {save.records.daily[dayKey(g.startedAt)]?.moves}회
                </p>
              )}
              <div className="row">
                <button onClick={() => start(n, true)}>다시 도전</button>
                <button
                  className="primary"
                  onClick={() => (daily ? open("게임 모드") : start(n))}
                >
                  {daily ? "모드 변경" : "새 게임"}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
