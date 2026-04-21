import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getSessionResult } from "../lib/api";
import { useGameStore } from "../store/gameStore";

export default function ResultsPage() {
  const { id } = useParams();
  const lastResult = useGameStore((state) => state.lastResult);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadResult() {
      if (lastResult && lastResult.session_id === id) {
        setResult(lastResult);
        setError("");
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
  }, [id, lastResult]);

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
    <main className="page shell results-page">
      <section className="panel results-panel">
        <p className="eyebrow">Results</p>
        <h1>Time's Up</h1>
        <p className="muted">Room {result.room_code}{result.isOffline ? " • Offline practice" : ""}</p>
        <div className="results-grid">
          <section className="card">
            <p className="eyebrow">Your Score</p>
            <strong className="stat-value">{result.stats.score}</strong>
            <p className="muted">Correct: {result.stats.correct}</p>
            <p className="muted">Best streak: {result.stats.best_streak}</p>
            <p className="muted">XP earned: {result.stats.xp_earned}</p>
          </section>
          <section className="card">
            <p className="eyebrow">Final Rankings</p>
            <div className="score-list">
              {result.final_rankings.map((player) => (
                <div className="score-row" key={player.username}>
                  <span>{player.rank}</span>
                  <span>{player.username}{player.is_me ? " (You)" : ""}</span>
                  <strong>{player.score}</strong>
                </div>
              ))}
            </div>
          </section>
        </div>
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
