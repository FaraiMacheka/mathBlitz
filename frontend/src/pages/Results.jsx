import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getSessionResult } from "../lib/api";
import { useGameStore } from "../store/gameStore";

export default function ResultsPage() {
  const { id } = useParams();
  const sessionId = useGameStore((state) => state.sessionId);
  const roomCode = useGameStore((state) => state.roomCode);
  const myScore = useGameStore((state) => state.myScore);
  const bestStreak = useGameStore((state) => state.bestStreak);
  const incorrectCount = useGameStore((state) => state.incorrectCount);
  const incorrectAnswers = useGameStore((state) => state.incorrectAnswers);
  const players = useGameStore((state) => state.players);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const localFallbackResult = useMemo(() => {
    if (id !== "offline-session") {
      return null;
    }

    const finalRankings = [...players]
      .sort((a, b) => b.score - a.score)
      .map((player, index) => ({
        rank: index + 1,
        username: player.username,
        score: player.score,
        answered: player.answered ?? 0,
        incorrect: player.incorrect ?? 0,
        is_me: Boolean(player.is_me),
      }));

    const correct = Math.max(0, (players.find((player) => player.is_me)?.answered ?? 0));
    const totalAttempts = correct + incorrectCount;

    return {
      session_id: sessionId || "offline-session",
      room_code: roomCode || "LOCAL",
      final_rankings: finalRankings,
      incorrect_answers: incorrectAnswers.map((item, index) => ({ ...item, question_num: index + 1 })),
      stats: {
        score: myScore,
        correct,
        incorrect: incorrectCount,
        accuracy: totalAttempts ? Number(((correct / totalAttempts) * 100).toFixed(1)) : 0,
        best_streak: bestStreak,
        xp_earned: correct * 2,
      },
    };
  }, [bestStreak, id, incorrectAnswers, incorrectCount, myScore, players, roomCode, sessionId]);

  useEffect(() => {
    let ignore = false;

    async function loadResult() {
      if (id === "offline-session") {
        if (!ignore) {
          setResult(localFallbackResult);
        }
        return;
      }

      try {
        const data = await getSessionResult(id);
        if (!ignore) {
          setResult(data);
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError.message);
        }
      }
    }

    loadResult();
    return () => {
      ignore = true;
    };
  }, [id, localFallbackResult]);

  if (error) {
    return (
      <main className="page shell">
        <section className="panel">
          <p className="eyebrow">Results</p>
          <h1>Unable To Load Results</h1>
          <p className="muted">{error}</p>
        </section>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="page shell">
        <section className="panel">
          <p className="eyebrow">Results</p>
          <h1>Loading Results...</h1>
        </section>
      </main>
    );
  }

  return (
    <main className="page results-shell">
      <section className="hero-panel panel results-hero">
        <div className="hero-copy">
          <p className="eyebrow">Results</p>
          <h1>Time’s up. Here’s how the round really went.</h1>
          <p className="muted hero-text">
            Strong rounds are more than a final number. Accuracy, streak discipline, and how you recover from mistakes all shape your climb.
          </p>
          <div className="hero-badges">
            <span className="hero-chip">Room {result.room_code}</span>
            <span className="hero-chip">Score {result.stats.score}</span>
            <span className="hero-chip">Accuracy {result.stats.accuracy}%</span>
          </div>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <span>Correct</span>
            <strong>{result.stats.correct}</strong>
          </div>
          <div className="hero-stat">
            <span>Incorrect</span>
            <strong>{result.stats.incorrect ?? 0}</strong>
          </div>
          <div className="hero-stat">
            <span>Best Streak</span>
            <strong>{result.stats.best_streak}</strong>
          </div>
          <div className="hero-stat">
            <span>XP Earned</span>
            <strong>{result.stats.xp_earned}</strong>
          </div>
        </div>
      </section>

      <section className="results-panel stack results-content">
        <div className="results-grid">
          <section className="card results-summary-card">
            <p className="eyebrow">Your Score</p>
            <strong className="stat-value">{result.stats.score}</strong>
            <p className="muted">Correct: {result.stats.correct}</p>
            <p className="muted">Incorrect: {result.stats.incorrect ?? 0}</p>
            <p className="muted">Best streak: {result.stats.best_streak}</p>
            <p className="muted">XP earned: {result.stats.xp_earned}</p>
          </section>
          <section className="card board-card">
            <div className="board-header-row">
              <div>
                <p className="eyebrow">Final Rankings</p>
                <h2>Where you finished</h2>
              </div>
            </div>
            <div className="score-list leaderboard-list">
              {result.final_rankings.map((player) => (
                <div className={`score-row leaderboard-row${player.is_me ? " current-user" : ""}`} key={player.username}>
                  <span className="rank-pill">#{player.rank}</span>
                  <span>{player.username}{player.is_me ? " (You)" : ""}</span>
                  <strong>{player.score}</strong>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="card stack spotlight-card">
          <p className="eyebrow">Incorrect Answers</p>
          <p className="muted">Reviewing misses makes the next round sharper. These are the answers that cost you momentum.</p>
          <div className="miss-list">
            {(result.incorrect_answers || []).length === 0 ? <p className="muted">No incorrect answers this round. Clean sheet.</p> : null}
            {(result.incorrect_answers || []).map((item, index) => (
              <div className="miss-card" key={`${item.question}-${index}`}>
                <span className="rank-pill">#{item.question_num || index + 1}</span>
                <strong>{item.question}</strong>
                <p className="muted">Your answer: {item.submitted_answer ?? item.submittedAnswer}</p>
                <p className="muted">Correct answer: {item.correct_answer ?? item.correctAnswer}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="stack actions-row">
          <Link className="button" to="/">
            Play Again
          </Link>
          <Link className="button button-secondary" to="/leaderboard">
            View Leaderboard
          </Link>
        </div>
      </section>
    </main>
  );
}
