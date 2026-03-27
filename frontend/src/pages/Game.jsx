import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import AnswerInput from "../components/AnswerInput";
import QuestionCard from "../components/QuestionCard";
import Scoreboard from "../components/Scoreboard";
import StreakCounter from "../components/StreakCounter";
import Timer from "../components/Timer";
import { useWebSocket } from "../hooks/useWebSocket";
import { createGame, joinGame } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useGameStore } from "../store/gameStore";

const DIFFICULTY_RANGES = {
  easy: [1, 10],
  medium: [1, 20],
  hard: [5, 50],
  extreme: [10, 99],
};

const OPERATION_OPTIONS = [
  { value: "mixed", label: "Mixed", icon: "◎" },
  { value: "add", label: "Add", icon: "+" },
  { value: "sub", label: "Subtract", icon: "−" },
  { value: "mul", label: "Multiply", icon: "×" },
  { value: "div", label: "Divide", icon: "÷" },
];

const DIFFICULTY_OPTIONS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "extreme", label: "Extreme" },
];

const OPERATION_LABELS = {
  mixed: "Mixed Skills",
  add: "Addition",
  sub: "Subtraction",
  mul: "Multiplication",
  div: "Division",
};

const DIFFICULTY_LABELS = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  extreme: "Extreme",
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateLocalQuestion(selectedOperation, selectedDifficulty) {
  const availableOperations = ["add", "sub", "mul", "div"];
  const operation = selectedOperation === "mixed" ? availableOperations[Math.floor(Math.random() * availableOperations.length)] : selectedOperation;
  const [lo, hi] = DIFFICULTY_RANGES[selectedDifficulty] || DIFFICULTY_RANGES.medium;
  let a = randomInt(lo, hi);
  let b = randomInt(lo, hi);

  if (operation === "sub") {
    const larger = Math.max(a, b);
    const smaller = Math.min(a, b);
    a = larger;
    b = smaller;
  }

  if (operation === "div") {
    b = randomInt(1, Math.max(2, Math.min(12, hi)));
    const multiplier = randomInt(Math.max(1, lo), Math.max(2, Math.min(12, hi)));
    a = b * multiplier;
  }

  const symbols = { add: "+", sub: "-", mul: "x", div: "/" };
  const answer = operation === "add" ? a + b : operation === "sub" ? a - b : operation === "mul" ? a * b : a / b;
  return { question: `${a} ${symbols[operation]} ${b}`, answer, operation };
}

export default function GamePage() {
  const navigate = useNavigate();
  const { roomCode } = useParams();
  const isNative = Capacitor.isNativePlatform();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const logout = useAuthStore((state) => state.logout);
  const setGuest = useAuthStore((state) => state.setGuest);
  const sessionId = useGameStore((state) => state.sessionId);
  const currentQuestion = useGameStore((state) => state.currentQuestion);
  const myMultiplier = useGameStore((state) => state.myMultiplier);
  const myScore = useGameStore((state) => state.myScore);
  const myStreak = useGameStore((state) => state.myStreak);
  const bestStreak = useGameStore((state) => state.bestStreak);
  const incorrectCount = useGameStore((state) => state.incorrectCount);
  const lastAnswerResult = useGameStore((state) => state.lastAnswerResult);
  const players = useGameStore((state) => state.players);
  const roomCodeState = useGameStore((state) => state.roomCode);
  const secondsRemaining = useGameStore((state) => state.secondsRemaining);
  const statusValue = useGameStore((state) => state.status);
  const countdown = useGameStore((state) => state.countdown);
  const setSession = useGameStore((state) => state.setSession);
  const setQuestion = useGameStore((state) => state.setQuestion);
  const setAnswerResult = useGameStore((state) => state.setAnswerResult);
  const updateScores = useGameStore((state) => state.updateScores);
  const tickTimer = useGameStore((state) => state.tickTimer);`r`n  const resetGame = useGameStore((state) => state.reset);
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState("Loading match...");
  const [offlineMode, setOfflineMode] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState("medium");
  const [selectedOperation, setSelectedOperation] = useState("mixed");
  const [creatingRound, setCreatingRound] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [localPaused, setLocalPaused] = useState(false);
  const autoStartedRef = useRef(false);`r`n  const shouldAutoStartRef = useRef(Boolean(location.state?.autoStart));
  const bootstrappedRef = useRef(false);
  const offlineAnswerRef = useRef(null);
  const offlineQuestionTextRef = useRef("");
  const offlineQuestionNumRef = useRef(0);

  const nextOfflineQuestion = useCallback(() => {
    const generated = generateLocalQuestion(selectedOperation, selectedDifficulty);
    offlineQuestionNumRef.current += 1;
    offlineAnswerRef.current = generated.answer;
    offlineQuestionTextRef.current = generated.question;
    setQuestion({
      q_id: `offline-${offlineQuestionNumRef.current}`,
      question: generated.question,
      question_num: offlineQuestionNumRef.current,
      operation: generated.operation,
    });
  }, [selectedDifficulty, selectedOperation, setQuestion]);

  const startConfiguredRound = useCallback(async () => {
    setCreatingRound(true);
    try {
      const session = await createGame({ mode: "multiplayer", operation: selectedOperation, difficulty: selectedDifficulty });
      setMobileSheetOpen(false);
      setLocalPaused(false);
      navigate(`/game/${session.room_code}`, { replace: true });
    } catch (error) {
      setStatus(`Unable to start configured round: ${error.message}`);
    } finally {
      setCreatingRound(false);
    }
  }, [navigate, selectedDifficulty, selectedOperation]);

  useEffect(() => {
    let ignore = false;

    async function bootstrapRoom() {
      try {
        if (!user) {
          setGuest({ username: `Guest${Math.floor(Math.random() * 900 + 100)}`, email: null });
        }

        if (!roomCode) {
          if (bootstrappedRef.current) {
            return;
          }
          bootstrappedRef.current = true;
          const session = await createGame({ mode: "multiplayer", operation: "mixed", difficulty: "medium" });
          if (!ignore) {
            navigate(`/game/${session.room_code}`, { replace: true });
          }
          return;
        }

        const session = await joinGame(roomCode);
        if (ignore) {
          return;
        }
        setSelectedDifficulty(session.difficulty || "medium");
        setSelectedOperation(session.operation || "mixed");
        setSession({
          sessionId: session.session_id,
          roomCode: session.room_code,
          status: session.status || "lobby",
          players: session.players || [],
          currentQuestion: session.current_question || null,
          secondsRemaining: session.seconds_remaining || session.duration_seconds || 60,
          incorrectCount: 0,
          bestStreak: 0,
          lastAnswerResult: null,
          incorrectAnswers: [],
        });
        setStatus(shouldAutoStartRef.current ? "Starting your round..." : "Tap Start New Round when you are ready.");
      } catch (error) {
        setStatus(`Unable to load match: ${error.message}`);
      }
    }

    autoStartedRef.current = false;
    setOfflineMode(false);
    setLocalPaused(false);
    bootstrapRoom();
    return () => {
      ignore = true;
    };
  }, [navigate, resetGame, roomCode, setGuest, setSession, user]);

  useEffect(() => {
    if (roomCode) {
      bootstrappedRef.current = false;
    }
  }, [roomCode]);

  const onMessage = useCallback(
    (message) => {
      if (message.type === "room_state") {
        setSession({
          sessionId: message.payload.session_id,
          roomCode: message.payload.room_code,
          status: message.payload.status || "lobby",
          players: message.payload.players || [],
          currentQuestion: message.payload.current_question || null,
          secondsRemaining: message.payload.seconds_remaining || 60,
          countdown: null,
        });
        return;
      }

      if (message.type === "game_starting") {
        setSession({ status: "countdown", countdown: message.payload.countdown });
        setStatus(`Game starting in ${message.payload.countdown}...`);
        return;
      }

      if (message.type === "new_question") {
        setOfflineMode(false);
        setSession({ status: "active", countdown: null });
        setQuestion(message.payload);
        setStatus("Solve fast and keep the streak alive.");
        return;
      }

      if (message.type === "answer_result") {
        setSession({
          myScore: message.payload.score,
          myStreak: message.payload.streak,
          myMultiplier: message.payload.multiplier,
          players: message.payload.players || [],
        });
        setAnswerResult({
          correct: message.payload.correct,
          submittedAnswer: message.payload.submitted_answer,
          correctAnswer: message.payload.correct_answer,
          question: message.payload.question,
          incorrectCount: message.payload.incorrect_count,
          bestStreak: message.payload.best_streak,
        });
        setStatus(
          message.payload.correct
            ? `Correct! +${message.payload.points_awarded}`
            : `${message.payload.question} = ${message.payload.correct_answer}. You entered ${message.payload.submitted_answer}.`
        );
        setAnswer("");
        return;
      }

      if (message.type === "score_update") {
        updateScores(message.payload.players || []);
        return;
      }

      if (message.type === "timer_tick") {
        tickTimer(message.payload.seconds_remaining);
        return;
      }

      if (message.type === "game_over") {
        setSession({ status: "finished", countdown: null, secondsRemaining: 0 });
        navigate(`/results/${message.payload.session_id}`);
      }
    },
    [navigate, setAnswerResult, setQuestion, setSession, tickTimer, updateScores]
  );

  const { send, isConnected } = useWebSocket(roomCode || roomCodeState, token, onMessage);

  useEffect(() => {
    const activeRoom = roomCode || roomCodeState;
    if (!activeRoom || autoStartedRef.current || statusValue !== "lobby" || !isConnected || offlineMode) {
      return;
    }

    autoStartedRef.current = true;
    setStatus("Starting match...");
    send("player_ready");
  }, [isConnected, offlineMode, roomCode, roomCodeState, send, statusValue]);

  useEffect(() => {
    if (!autoStartedRef.current || isConnected || offlineMode || statusValue === "active") {
      return;
    }

    const timer = window.setTimeout(() => {
      setOfflineMode(true);
      setSession({ status: "active", countdown: null, secondsRemaining: 60, myScore: 0, myStreak: 0, myMultiplier: 1 });
      offlineQuestionNumRef.current = 0;
      nextOfflineQuestion();
      setStatus("Practice mode is running locally.");
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [isConnected, nextOfflineQuestion, offlineMode, setSession, statusValue]);

  useEffect(() => {
    if (!offlineMode || statusValue !== "active" || localPaused) {
      return;
    }

    const interval = window.setInterval(() => {
      tickTimer((current) => Math.max(current - 1, 0));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [localPaused, offlineMode, statusValue, tickTimer]);

  useEffect(() => {
    if (!offlineMode || secondsRemaining !== 0) {
      return;
    }
    navigate(`/results/${sessionId || "offline-session"}`);
  }, [navigate, offlineMode, secondsRemaining, sessionId]);

  const controlsEnabled = Boolean(currentQuestion) && !localPaused;
  const activeModeLabel = offlineMode ? "Practice" : "Live";
  const progressTiles = useMemo(
    () => [
      { label: "Mode", value: activeModeLabel },
      { label: "Operation", value: OPERATION_LABELS[selectedOperation] || "Mixed Skills" },
      { label: "Difficulty", value: DIFFICULTY_LABELS[selectedDifficulty] || "Medium" },
      { label: "Session", value: sessionId || "Preparing" },
    ],
    [activeModeLabel, selectedDifficulty, selectedOperation, sessionId]
  );

  const topPlayers = useMemo(() => players.slice(0, 3), [players]);
  const pauseButtonLabel = localPaused ? "Resume" : "Pause";

  function handleSubmit(event) {
    event.preventDefault();
    if (!answer || localPaused) {
      return;
    }

    if (offlineMode) {
      const numericAnswer = Number(answer);
      const correct = numericAnswer === offlineAnswerRef.current;
      const nextStreak = correct ? myStreak + 1 : 0;
      const best = Math.max(bestStreak, nextStreak);
      const multiplier = nextStreak >= 20 ? 3 : nextStreak >= 10 ? 2 : nextStreak >= 5 ? 1.5 : 1;
      const points = correct ? 10 * multiplier : 0;
      const nextIncorrect = correct ? incorrectCount : incorrectCount + 1;
      setSession({
        myScore: myScore + points,
        myStreak: nextStreak,
        myMultiplier: multiplier,
        bestStreak: best,
        incorrectCount: nextIncorrect,
      });
      setAnswerResult({
        correct,
        submittedAnswer: numericAnswer,
        correctAnswer: offlineAnswerRef.current,
        question: offlineQuestionTextRef.current,
        incorrectCount: nextIncorrect,
        bestStreak: best,
      });
      setStatus(
        correct ? `Correct! +${points}` : `${offlineQuestionTextRef.current} = ${offlineAnswerRef.current}. You entered ${numericAnswer}.`
      );
      setAnswer("");
      nextOfflineQuestion();
      return;
    }

    if (!isConnected) {
      setStatus("Connecting live round...");
      return;
    }

    if (statusValue !== "active") {
      setStatus("Starting match...");
      send("player_ready");
      return;
    }

    send("submit_answer", { answer: Number(answer) });
    window.setTimeout(() => send("request_next"), 150);
  }

  function handleSkip() {
    if (localPaused) {
      return;
    }

    if (offlineMode) {
      setAnswer("");
      setStatus("Question skipped.");
      nextOfflineQuestion();
      return;
    }

    if (!isConnected) {
      setStatus("Connecting live round...");
      return;
    }

    if (statusValue !== "active") {
      setStatus("Starting match...");
      send("player_ready");
      return;
    }

    setAnswer("");
    setStatus("Question skipped.");
    send("request_next");
  }

  function handleMobileNavigate(path) {
    setMobileSheetOpen(false);
    navigate(path);
  }

  function handleLogout() {
    logout();
    setMobileSheetOpen(false);
    navigate("/");
  }

  function handlePauseToggle() {
    if (!offlineMode) {
      setMobileSheetOpen((value) => !value);
      return;
    }

    if (localPaused) {
      setLocalPaused(false);
      setStatus("Practice round resumed.");
      return;
    }

    setLocalPaused(true);
    setMobileSheetOpen(true);
    setStatus("Practice round paused.");
  }

  function handleResumeFromSheet() {
    setMobileSheetOpen(false);
    if (offlineMode) {
      setLocalPaused(false);
      setStatus("Practice round resumed.");
    }
  }

  return (
    <main className="page game-shell">
      <section className="hero-panel panel desktop-hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Play Instantly</p>
          <h1>Train speed, chase streaks, climb the board.</h1>
          <p className="muted hero-text">
            Math Blitz drops you straight into a timed mental-math session. Stay as a guest for practice or sign in to lock in your rank,
            profile rewards, and champion streak badges.
          </p>
          <div className="hero-badges">
            <span className="hero-chip">60-second rounds</span>
            <span className="hero-chip">Guest-first access</span>
            <span className="hero-chip">Top-25 rewards</span>
          </div>
        </div>
        <div className="hero-stats">
          {progressTiles.map((tile) => (
            <div className="hero-stat" key={tile.label}>
              <span>{tile.label}</span>
              <strong>{tile.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="mobile-ultra-bar">
        <div className="mobile-hud-chip">
          <span>Time</span>
          <strong>{secondsRemaining}s</strong>
        </div>
        <div className="mobile-hud-chip score-chip">
          <span>Score</span>
          <strong>{myScore}</strong>
        </div>
        <button className="menu-icon-button pause-icon-button" type="button" onClick={handlePauseToggle} aria-label={pauseButtonLabel}>
          {localPaused ? "▶" : "Ⅱ"}
        </button>
      </section>

      {isNative && mobileSheetOpen ? (
        <section className="mobile-sheet-backdrop" onClick={() => setMobileSheetOpen(false)}>
          <div className="mobile-sheet" onClick={(event) => event.stopPropagation()}>
            <div className="mobile-sheet-header">
              <div>
                <p className="eyebrow">{offlineMode ? "Pause Menu" : "Game Menu"}</p>
                <h2>{offlineMode ? (localPaused ? "Practice Paused" : "Practice Controls") : "Live Round Controls"}</h2>
              </div>
              <button className="menu-icon-button" type="button" onClick={() => setMobileSheetOpen(false)} aria-label="Close game menu">
                ×
              </button>
            </div>
            <div className="mobile-sheet-links">
              <button className="button" type="button" onClick={handleResumeFromSheet}>{offlineMode ? (localPaused ? "▶ Resume Round" : "Ⅱ Pause Menu") : "↩ Return To Game"}</button>
              <button className="button button-secondary" type="button" onClick={() => handleMobileNavigate("/")}>🎮 Game</button>
              <button className="button button-secondary" type="button" onClick={() => handleMobileNavigate("/leaderboard")}>🏆 Leaderboard</button>
              <button className="button button-secondary" type="button" onClick={() => handleMobileNavigate(user?.username ? `/profile/${user.username}` : "/register")}>👤 Profile</button>
              {isGuest ? (
                <>
                  <button className="button button-secondary" type="button" onClick={() => handleMobileNavigate("/login")}>🔐 Login</button>
                  <button className="button button-secondary" type="button" onClick={() => handleMobileNavigate("/register")}>✨ Register</button>
                </>
              ) : (
                <button className="button button-secondary" type="button" onClick={handleLogout}>↪ Logout</button>
              )}
            </div>
            <div className="mobile-sheet-setup stack">
              <div className="stack">
                <p className="eyebrow">Operation</p>
                <div className="segment-row">
                  {OPERATION_OPTIONS.map((option) => (
                    <button
                      className={`segment-chip${selectedOperation === option.value ? " active" : ""}`}
                      key={option.value}
                      type="button"
                      onClick={() => setSelectedOperation(option.value)}
                    >
                      <span>{option.icon}</span>
                      <strong>{option.label}</strong>
                    </button>
                  ))}
                </div>
              </div>
              <div className="stack">
                <p className="eyebrow">Difficulty</p>
                <div className="segment-row difficulty-row">
                  {DIFFICULTY_OPTIONS.map((option) => (
                    <button
                      className={`segment-chip${selectedDifficulty === option.value ? " active" : ""}`}
                      key={option.value}
                      type="button"
                      onClick={() => setSelectedDifficulty(option.value)}
                    >
                      <strong>{option.label}</strong>
                    </button>
                  ))}
                </div>
              </div>
              <button className="button" type="button" onClick={startConfiguredRound} disabled={creatingRound}>
                {creatingRound ? "Starting..." : "⚡ Start New Round"}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <div className="game-layout">
        <aside className="stack desktop-only-panel">
          <Scoreboard players={players} />
          <section className="card spotlight-card">
            <p className="eyebrow">Why Register</p>
            <p className="muted">Keep your name on the leaderboard, show your avatar in the top 25, and build a weekly champion streak.</p>
          </section>
        </aside>
        <section className="stack">
          <section className="panel mobile-top-panel">
            <div className="panel-header-row compact-header-row desktop-setup-header">
              <div>
                <p className="eyebrow">Math Blitz</p>
                <h2 className="room-title">{roomCodeState || roomCode || "Creating room..."}</h2>
              </div>
              <span className={`live-pill${offlineMode ? " offline" : ""}`}>{activeModeLabel}</span>
            </div>
            <div className="setup-grid desktop-setup-grid">
              <label className="setup-field">
                <span>Operation</span>
                <select value={selectedOperation} onChange={(event) => setSelectedOperation(event.target.value)}>
                  <option value="mixed">Mixed</option>
                  <option value="add">Addition</option>
                  <option value="sub">Subtraction</option>
                  <option value="mul">Multiplication</option>
                  <option value="div">Division</option>
                </select>
              </label>
              <label className="setup-field">
                <span>Difficulty</span>
                <select value={selectedDifficulty} onChange={(event) => setSelectedDifficulty(event.target.value)}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                  <option value="extreme">Extreme</option>
                </select>
              </label>
              <button className="button" type="button" onClick={startConfiguredRound} disabled={creatingRound}>
                {creatingRound ? "Starting..." : "Start New Round"}
              </button>
            </div>
            <p className="muted compact-status">{status}</p>
            {lastAnswerResult && !lastAnswerResult.correct ? (
              <section className="answer-feedback answer-feedback-error">
                <p className="eyebrow">Incorrect</p>
                <strong>{lastAnswerResult.question}</strong>
                <p className="muted">You answered {lastAnswerResult.submittedAnswer}. Correct answer: {lastAnswerResult.correctAnswer}.</p>
              </section>
            ) : null}
            {countdown ? <p className="countdown">{countdown}</p> : null}
          </section>

          <section className="mobile-game-hud">
            <div className="hud-pill">
              <span>Mode</span>
              <strong>{activeModeLabel}</strong>
            </div>
            <div className="hud-pill">
              <span>Streak</span>
              <strong>{myStreak}</strong>
            </div>
            <div className="hud-pill">
              <span>Best</span>
              <strong>{bestStreak}</strong>
            </div>
            <div className="hud-pill">
              <span>Misses</span>
              <strong>{incorrectCount}</strong>
            </div>
          </section>

          <section className="mobile-rivals-strip">
            {topPlayers.map((player, index) => (
              <div className="rival-pill" key={`${player.username}-${index}`}>
                <span>#{index + 1}</span>
                <strong>{player.username}</strong>
                <small>{player.score}</small>
              </div>
            ))}
          </section>

          <QuestionCard question={currentQuestion?.question || "Get ready..."} questionNum={currentQuestion?.question_num} />
          <AnswerInput
            answer={answer}
            onAnswerChange={setAnswer}
            onSubmit={handleSubmit}
            onSkip={handleSkip}
            disabled={!controlsEnabled}
          />
        </section>
        <aside className="stack desktop-only-panel">
          <Timer secondsRemaining={secondsRemaining} />
          <StreakCounter streak={myStreak} multiplier={myMultiplier} />
          <section className="card stat-card">
            <p className="eyebrow">Score</p>
            <strong className="stat-value">{myScore}</strong>
            <p className="muted">Best streak: {bestStreak}</p>
            <p className="muted">Incorrect answers: {incorrectCount}</p>
          </section>
        </aside>
      </div>
    </main>
  );
}


