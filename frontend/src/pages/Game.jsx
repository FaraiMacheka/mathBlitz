import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const setGuest = useAuthStore((state) => state.setGuest);
  const sessionId = useGameStore((state) => state.sessionId);
  const currentQuestion = useGameStore((state) => state.currentQuestion);
  const myMultiplier = useGameStore((state) => state.myMultiplier);
  const myScore = useGameStore((state) => state.myScore);
  const myStreak = useGameStore((state) => state.myStreak);
  const players = useGameStore((state) => state.players);
  const roomCodeState = useGameStore((state) => state.roomCode);
  const secondsRemaining = useGameStore((state) => state.secondsRemaining);
  const statusValue = useGameStore((state) => state.status);
  const countdown = useGameStore((state) => state.countdown);
  const setSession = useGameStore((state) => state.setSession);
  const setQuestion = useGameStore((state) => state.setQuestion);
  const setResult = useGameStore((state) => state.setResult);
  const updateScores = useGameStore((state) => state.updateScores);
  const tickTimer = useGameStore((state) => state.tickTimer);
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState("Loading match...");
  const [offlineMode, setOfflineMode] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState("medium");
  const [selectedOperation, setSelectedOperation] = useState("mixed");
  const [creatingRound, setCreatingRound] = useState(false);
  const [pendingStart, setPendingStart] = useState(false);
  const bootstrappedRef = useRef(false);
  const offlineAnswerRef = useRef(null);
  const offlineQuestionNumRef = useRef(0);
  const offlineCorrectCountRef = useRef(0);
  const offlineBestStreakRef = useRef(0);

  const nextOfflineQuestion = useCallback(() => {
    const generated = generateLocalQuestion(selectedOperation, selectedDifficulty);
    offlineQuestionNumRef.current += 1;
    offlineAnswerRef.current = generated.answer;
    setQuestion({
      q_id: `offline-${offlineQuestionNumRef.current}`,
      question: generated.question,
      question_num: offlineQuestionNumRef.current,
      operation: generated.operation,
    });
  }, [selectedDifficulty, selectedOperation, setQuestion]);

  const startConfiguredRound = useCallback(async () => {
    setCreatingRound(true);
    setResult(null);
    try {
      const activeRoom = roomCode || roomCodeState;
      // If we're already sitting in a fresh lobby with a live socket, just kick off the timer.
      if (activeRoom && statusValue === "lobby" && isConnected) {
        setStatus("Starting match...");
        send("player_ready");
        return;
      }
      // Otherwise spin up a new room with the current settings and queue the start for after connect.
      const session = await createGame({ mode: "multiplayer", operation: selectedOperation, difficulty: selectedDifficulty });
      setPendingStart(true);
      navigate(`/game/${session.room_code}`, { replace: true });
    } catch (error) {
      setStatus(`Unable to start configured round: ${error.message}`);
    } finally {
      setCreatingRound(false);
    }
  }, [isConnected, navigate, roomCode, roomCodeState, selectedDifficulty, selectedOperation, send, statusValue]);

  useEffect(() => {
    let ignore = false;

    async function bootstrapRoom() {
      try {
        if (!user) {
          setGuest({ username: `Guest${Math.floor(Math.random() * 900 + 100)}`, email: null });
        }
        setResult(null);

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
          secondsRemaining: session.seconds_remaining ?? session.duration_seconds ?? 60,
        });
        setStatus("Match ready. Connecting live updates...");
      } catch (error) {
        setStatus(`Unable to load match: ${error.message}`);
      }
    }

    setOfflineMode(false);
    bootstrapRoom();
    return () => {
      ignore = true;
    };
  }, [navigate, roomCode, setGuest, setSession, user]);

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
          secondsRemaining: message.payload.seconds_remaining ?? 60,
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
        setStatus("Solve as many questions as you can.");
        return;
      }

      if (message.type === "answer_result") {
        setSession({
          myScore: message.payload.score,
          myStreak: message.payload.streak,
          myMultiplier: message.payload.multiplier,
          players: message.payload.players || [],
        });
        setStatus(message.payload.correct ? `Correct! +${message.payload.points_awarded}` : "Not quite. Next question...");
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
    [navigate, setQuestion, setSession, tickTimer, updateScores]
  );

  const { send, isConnected, socketUrl, socketError, reconnectAttempt } = useWebSocket(roomCode || roomCodeState, token, onMessage);

  // The timer is user-initiated: when the player clicks "Start New Round" we either
  //  (a) the socket is already live in this room — `startConfiguredRound` sends `player_ready` directly, OR
  //  (b) the player just spun up a new room — flag `pendingStart` and fire `player_ready` here once connected.
  useEffect(() => {
    const activeRoom = roomCode || roomCodeState;
    if (!pendingStart || !activeRoom || statusValue !== "lobby" || !isConnected) {
      return;
    }
    setPendingStart(false);
    setStatus("Starting match...");
    send("player_ready");
  }, [isConnected, pendingStart, roomCode, roomCodeState, send, statusValue]);

  useEffect(() => {
    if (isConnected && statusValue === "lobby" && !pendingStart && !offlineMode) {
      setStatus("Ready when you are — click Start New Round to begin.");
    }
  }, [isConnected, offlineMode, pendingStart, statusValue]);

  useEffect(() => {
    // Offline fallback: only if the player asked to start, the socket can't connect, and we're not already active.
    if (!pendingStart || isConnected || offlineMode || statusValue === "active") {
      return;
    }

    const timer = window.setTimeout(() => {
      setPendingStart(false);
      setOfflineMode(true);
      setSession({ status: "active", countdown: null, secondsRemaining: 60, myScore: 0, myStreak: 0, myMultiplier: 1 });
      offlineQuestionNumRef.current = 0;
      offlineCorrectCountRef.current = 0;
      offlineBestStreakRef.current = 0;
      nextOfflineQuestion();
      setStatus("Live connection unavailable. Running in local practice mode.");
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [isConnected, nextOfflineQuestion, offlineMode, pendingStart, setSession, statusValue]);

  useEffect(() => {
    if (!offlineMode || statusValue !== "active") {
      return;
    }

    const interval = window.setInterval(() => {
      tickTimer((current) => Math.max(current - 1, 0));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [offlineMode, statusValue, tickTimer]);

  useEffect(() => {
    if (!offlineMode || secondsRemaining !== 0) {
      return;
    }
    setResult({
      session_id: sessionId || "offline-session",
      room_code: roomCode || roomCodeState || "OFFLINE",
      final_rankings: [
        {
          rank: 1,
          username: user?.username || "Guest",
          score: myScore,
          answered: offlineCorrectCountRef.current,
          streak: offlineBestStreakRef.current,
          is_me: true,
        },
      ],
      stats: {
        score: myScore,
        correct: offlineCorrectCountRef.current,
        best_streak: offlineBestStreakRef.current,
        xp_earned: offlineCorrectCountRef.current * 2,
      },
      isOffline: true,
    });
    navigate(`/results/${sessionId || "offline-session"}`);
  }, [myScore, navigate, offlineMode, roomCode, roomCodeState, secondsRemaining, sessionId, setResult, user?.username]);

  const controlsEnabled = Boolean(roomCode || roomCodeState || offlineMode);

  function handleSubmit(event) {
    event.preventDefault();
    if (!answer) {
      return;
    }

    if (offlineMode) {
      const numericAnswer = Number(answer);
      const correct = numericAnswer === offlineAnswerRef.current;
      const nextStreak = correct ? myStreak + 1 : 0;
      offlineBestStreakRef.current = Math.max(offlineBestStreakRef.current, nextStreak);
      const multiplier = nextStreak >= 20 ? 3 : nextStreak >= 10 ? 2 : nextStreak >= 5 ? 1.5 : 1;
      const points = correct ? 10 * multiplier : 0;
      if (correct) {
        offlineCorrectCountRef.current += 1;
      }
      setSession({
        myScore: myScore + points,
        myStreak: nextStreak,
        myMultiplier: multiplier,
      });
      setStatus(correct ? `Correct! +${points}` : "Not quite. Next question...");
      setAnswer("");
      nextOfflineQuestion();
      return;
    }

    if (!isConnected) {
      setStatus("Socket still connecting...");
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
    if (offlineMode) {
      setAnswer("");
      setStatus("Question skipped.");
      nextOfflineQuestion();
      return;
    }

    if (!isConnected) {
      setStatus("Socket still connecting...");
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

  return (
    <main className="page game-layout">
      <aside>
        <Scoreboard players={players} />
      </aside>
      <section className="stack">
        <section className="panel">
          <p className="eyebrow">Math Blitz</p>
          <h1>{roomCodeState || roomCode || "Creating room..."}</h1>
          <div className="setup-grid">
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
            <button
              className="button"
              type="button"
              onClick={startConfiguredRound}
              disabled={creatingRound || statusValue === "countdown" || statusValue === "active"}
            >
              {creatingRound
                ? "Starting..."
                : statusValue === "countdown" || statusValue === "active"
                  ? "Round In Progress"
                  : "Start New Round"}
            </button>
          </div>
          <p className="muted">{status}</p>
          <p className="muted">Player: {user?.username || "Guest"}{isGuest ? " (guest)" : ""}</p>
          <p className="muted">Session: {sessionId || "pending"}</p>
          <p className="muted">Mode: {offlineMode ? "local practice" : "live multiplayer"}</p>
          <p className="muted">
            Socket: {isConnected ? "connected" : reconnectAttempt > 0 ? `reconnecting (attempt ${reconnectAttempt})` : "connecting"}
          </p>
          <p className="muted socket-url">WS URL: {socketUrl || "waiting for room"}</p>
          {socketError ? <p className="muted">WS Error: {socketError}</p> : null}
          {countdown ? <p className="countdown">{countdown}</p> : null}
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
      <aside className="stack">
        <Timer secondsRemaining={secondsRemaining} />
        <StreakCounter streak={myStreak} multiplier={myMultiplier} />
        <section className="card stat-card">
          <p className="eyebrow">Score</p>
          <strong className="stat-value">{myScore}</strong>
        </section>
      </aside>
    </main>
  );
}
