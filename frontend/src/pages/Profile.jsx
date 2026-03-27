import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { getMyHistory, getProfile } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useGameStore } from "../store/gameStore";

export default function ProfilePage() {
  const { user: routeUsername } = useParams();
  const authUser = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const token = useAuthStore((state) => state.token);
  const myScore = useGameStore((state) => state.myScore);
  const myStreak = useGameStore((state) => state.myStreak);
  const bestStreak = useGameStore((state) => state.bestStreak);
  const incorrectCount = useGameStore((state) => state.incorrectCount);
  const currentQuestion = useGameStore((state) => state.currentQuestion);
  const secondsRemaining = useGameStore((state) => state.secondsRemaining);
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  const username = useMemo(() => routeUsername || authUser?.username || "Guest", [authUser, routeUsername]);
  const isOwnProfile = Boolean(authUser?.username && authUser.username === username && token && !isGuest);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      if (!username || username === "Guest") {
        setProfile(null);
        setHistory([]);
        return;
      }

      try {
        const profileData = await getProfile(username);
        if (ignore) {
          return;
        }
        setProfile(profileData);

        if (isOwnProfile) {
          const historyData = await getMyHistory(5);
          if (!ignore) {
            setHistory(historyData.items || []);
          }
        } else if (!ignore) {
          setHistory([]);
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError.message);
        }
      }
    }

    loadData();
    return () => {
      ignore = true;
    };
  }, [isOwnProfile, token, username]);

  return (
    <main className="page profile-shell">
      <section className="hero-panel panel profile-hero">
        <div className="hero-copy">
          <p className="eyebrow">Profile</p>
          <h1>{profile?.profile_picture_unlocked ? `${profile.profile_avatar || "👤"} ${username}` : username}</h1>
          <p className="muted hero-text">
            {isGuest && !routeUsername
              ? "You are playing as a guest. Register or login to save your progress, unlock profile picture display, and earn weekly champion badges."
              : isOwnProfile
                ? "Your profile blends live session momentum with saved progress, badge incentives, and public reputation."
                : "Public player card for a Math Blitz competitor."}
          </p>
          <div className="hero-badges">
            <span className="hero-chip">XP and level tracking</span>
            <span className="hero-chip">Champion badge progression</span>
            <span className="hero-chip">Recent game history</span>
          </div>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <span>Level</span>
            <strong>{profile?.level ?? (isGuest ? "Guest" : "-")}</strong>
          </div>
          <div className="hero-stat">
            <span>XP</span>
            <strong>{profile?.xp ?? 0}</strong>
          </div>
          <div className="hero-stat">
            <span>Games Played</span>
            <strong>{profile?.total_games ?? 0}</strong>
          </div>
          <div className="hero-stat">
            <span>Accuracy</span>
            <strong>{profile?.average_accuracy ? `${Math.round(profile.average_accuracy * 100)}%` : "-"}</strong>
          </div>
        </div>
      </section>

      <section className="results-panel stack profile-content">
        {error ? <p className="muted">Unable to load profile details: {error}</p> : null}
        <div className="results-grid profile-summary-grid">
          <section className="card stat-card profile-summary-card">
            <p className="eyebrow">Current Score</p>
            <strong className="stat-value">{myScore}</strong>
            <p className="muted">Your live round total.</p>
          </section>
          <section className="card stat-card profile-summary-card">
            <p className="eyebrow">Current Streak</p>
            <strong className="stat-value">{myStreak}</strong>
            <p className="muted">Momentum in the current session.</p>
          </section>
          <section className="card stat-card profile-summary-card">
            <p className="eyebrow">Best Session Streak</p>
            <strong>{bestStreak}</strong>
            <p className="muted">Longest uninterrupted run in this session.</p>
          </section>
          <section className="card stat-card profile-summary-card">
            <p className="eyebrow">Incorrect Answers</p>
            <strong>{incorrectCount}</strong>
            <p className="muted">Misses from the current session.</p>
          </section>
        </div>

        <div className="results-grid profile-feature-grid">
          <section className="card">
            <p className="eyebrow">Live Session</p>
            <p className="muted">Question: {currentQuestion?.question || "Waiting for round"}</p>
            <p className="muted">Time left: {secondsRemaining}s</p>
          </section>
          <section className="card">
            <p className="eyebrow">Saved Profile</p>
            <p className="muted">Profile picture: {profile?.profile_picture_unlocked ? "Unlocked" : "Top 25 required"}</p>
            <p className="muted">Weekly #1 streak: {profile?.number_one_weeks ?? 0} weeks</p>
            <p className="muted">Next goal: {profile?.next_badge_goal || "Keep playing to unlock the next reward."}</p>
          </section>
        </div>

        <div className="results-grid profile-feature-grid">
          <section className="card stack incentive-card">
            <p className="eyebrow">Champion Incentives</p>
            <p className="muted">Top 25 players unlock a visible profile picture on the leaderboard.</p>
            <p className="muted">Hold the #1 position for consecutive weeks to unlock evolving champion medals.</p>
            <div className="badge-row">
              <span className={`badge-chip${profile?.profile_picture_unlocked ? " badge-unlocked" : ""}`}>
                {profile?.profile_picture_unlocked ? "Avatar display unlocked" : "Avatar locked"}
              </span>
              <span className="badge-chip">#1 streak: {profile?.number_one_weeks ?? 0} weeks</span>
            </div>
          </section>
          <section className="card spotlight-card">
            <p className="eyebrow">Public Reputation</p>
            <p className="muted">The fastest players build a recognizable public identity. Consistency, not just one hot round, is what keeps a badge alive.</p>
          </section>
        </div>

        <section className="card">
          <p className="eyebrow">Badges</p>
          <div className="badge-row">
            {(profile?.badges || (isGuest ? ["guest-player"] : [])).map((badge) => (
              <span className="badge-chip" key={badge}>{badge}</span>
            ))}
            {(profile?.champion_badges || []).map((badge) => (
              <span className="badge-chip badge-unlocked" key={badge}>{badge}</span>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="board-header-row">
            <div>
              <p className="eyebrow">Recent Games</p>
              <h2>Saved match history</h2>
            </div>
            {isOwnProfile ? <span className="hero-chip">Private to you</span> : <span className="hero-chip">Public profile view</span>}
          </div>
          <div className="score-list leaderboard-list">
            {!isOwnProfile ? <p className="muted">Recent game history is only shown on your own signed-in profile.</p> : null}
            {isOwnProfile && history.length === 0 ? <p className="muted">No saved history yet.</p> : null}
            {history.map((item) => (
              <div className="score-row leaderboard-row" key={item.id}>
                <span className="rank-pill">#{item.rank}</span>
                <span>
                  {item.operation} / {item.difficulty}
                </span>
                <strong>{item.score}</strong>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
