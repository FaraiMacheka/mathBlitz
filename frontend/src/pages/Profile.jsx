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
    <main className="page shell profile-page">
      <section className="panel results-panel stack">
        <p className="eyebrow">Profile</p>
        <h1>{profile?.profile_picture_unlocked ? `${profile.profile_avatar || "👤"} ${username}` : username}</h1>
        <p className="muted">
          {isGuest && !routeUsername
            ? "You are playing as a guest. Register or login to save your progress, unlock profile picture display, and earn weekly champion badges."
            : isOwnProfile
              ? "This view combines your saved profile data with your current game state and leaderboard rewards."
              : "Public profile view for a Math Blitz player."}
        </p>
        {error ? <p className="muted">Unable to load profile details: {error}</p> : null}
        <div className="results-grid">
          <section className="card stat-card">
            <p className="eyebrow">Current Score</p>
            <strong className="stat-value">{myScore}</strong>
          </section>
          <section className="card stat-card">
            <p className="eyebrow">Current Streak</p>
            <strong className="stat-value">{myStreak}</strong>
          </section>
        </div>
        <div className="results-grid">
          <section className="card">
            <p className="eyebrow">Live Session</p>
            <p className="muted">Question: {currentQuestion?.question || "Waiting for round"}</p>
            <p className="muted">Time left: {secondsRemaining}s</p>
          </section>
          <section className="card">
            <p className="eyebrow">Saved Profile</p>
            <p className="muted">Level: {profile?.level ?? (isGuest ? "Guest" : "-")}</p>
            <p className="muted">XP: {profile?.xp ?? 0}</p>
            <p className="muted">Games played: {profile?.total_games ?? 0}</p>
            <p className="muted">Average accuracy: {profile?.average_accuracy ? `${Math.round(profile.average_accuracy * 100)}%` : "-"}</p>
            <p className="muted">Profile picture: {profile?.profile_picture_unlocked ? "Unlocked" : "Top 25 required"}</p>
          </section>
        </div>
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
          {profile?.next_badge_goal ? <p className="muted">Next badge goal: {profile.next_badge_goal}</p> : null}
        </section>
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
          <p className="eyebrow">Recent Games</p>
          <div className="score-list">
            {!isOwnProfile ? <p className="muted">Recent game history is only shown on your own signed-in profile.</p> : null}
            {isOwnProfile && history.length === 0 ? <p className="muted">No saved history yet.</p> : null}
            {history.map((item) => (
              <div className="score-row" key={item.id}>
                <span>#{item.rank}</span>
                <span>{item.operation} / {item.difficulty}</span>
                <strong>{item.score}</strong>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
