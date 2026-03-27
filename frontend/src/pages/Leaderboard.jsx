import { useEffect, useMemo, useState } from "react";
import { getAllTimeLeaderboard, getDailyLeaderboard, getMyRank } from "../lib/api";
import { useAuthStore } from "../store/authStore";

export default function LeaderboardPage() {
  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const token = useAuthStore((state) => state.token);
  const [daily, setDaily] = useState([]);
  const [allTime, setAllTime] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [incentives, setIncentives] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      try {
        const [dailyData, allTimeData] = await Promise.all([getDailyLeaderboard(), getAllTimeLeaderboard()]);
        if (ignore) {
          return;
        }

        setDaily(dailyData.items || []);
        setAllTime(allTimeData.items || []);
        setIncentives(dailyData.incentives || allTimeData.incentives || null);

        if (!isGuest && token) {
          const rankData = await getMyRank();
          if (!ignore) {
            setMyRank(rankData);
          }
        } else if (!ignore) {
          setMyRank(null);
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
  }, [isGuest, token]);

  const playerName = useMemo(() => user?.username || "Guest", [user]);
  const topPerformer = daily[0] || allTime[0] || null;

  function renderBoard(title, items) {
    return (
      <section className="card board-card">
        <div className="board-header-row">
          <div>
            <p className="eyebrow">{title}</p>
            <h2>{title === "Daily" ? "Today’s fastest minds" : "Hall of Fame"}</h2>
          </div>
          <span className="hero-chip">Top 25 unlocks avatars</span>
        </div>
        <div className="score-list leaderboard-list">
          {items.map((item) => {
            const isMe = item.username === playerName;
            return (
              <div className={`score-row leaderboard-row${isMe ? " current-user" : ""}`} key={`${title}-${item.rank}-${item.username}`}>
                <span className="rank-pill">#{item.rank}</span>
                <span className="leader-identity">
                  <span className="leader-avatar">{item.profile_picture_unlocked ? item.avatar : "•"}</span>
                  <span>
                    {item.username}
                    {isMe ? " (You)" : ""}
                  </span>
                </span>
                <strong>{item.score}</strong>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <main className="page leaderboard-shell">
      <section className="hero-panel panel leaderboard-hero">
        <div className="hero-copy">
          <p className="eyebrow">Leaderboard</p>
          <h1>Compete for the board, not just the buzzer.</h1>
          <p className="muted hero-text">
            Every fast session nudges you closer to visible status. Break into the top 25 to show your avatar, then protect the number-one
            spot long enough to earn champion medals.
          </p>
          <div className="hero-badges">
            <span className="hero-chip">Daily and all-time ladders</span>
            <span className="hero-chip">Top-25 avatar unlock</span>
            <span className="hero-chip">Weekly #1 badges</span>
          </div>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <span>Current Leader</span>
            <strong>{topPerformer ? `${topPerformer.avatar || "★"} ${topPerformer.username}` : "Loading"}</strong>
          </div>
          <div className="hero-stat">
            <span>Daily Best</span>
            <strong>{daily[0]?.score ?? "-"}</strong>
          </div>
          <div className="hero-stat">
            <span>All-Time Best</span>
            <strong>{allTime[0]?.score ?? "-"}</strong>
          </div>
          <div className="hero-stat">
            <span>Your State</span>
            <strong>{isGuest ? "Guest practice" : playerName}</strong>
          </div>
        </div>
      </section>

      <section className="results-panel stack leaderboard-content">
        {myRank ? (
          <div className="results-grid leaderboard-summary-grid">
            <section className="card stat-card leaderboard-summary-card">
              <p className="eyebrow">Daily Rank</p>
              <strong className="stat-value">#{myRank.daily_rank ?? "-"}</strong>
              <p className="muted">Your daily pace against the current field.</p>
            </section>
            <section className="card stat-card leaderboard-summary-card">
              <p className="eyebrow">All-Time Rank</p>
              <strong className="stat-value">#{myRank.all_time_rank ?? "-"}</strong>
              <p className="muted">Your long-term standing in the arena.</p>
            </section>
            <section className="card stat-card leaderboard-summary-card">
              <p className="eyebrow">Avatar Status</p>
              <strong>{myRank.profile_picture_unlocked ? "Unlocked" : "Locked"}</strong>
              <p className="muted">Top 25 players display their avatar beside their name.</p>
            </section>
            <section className="card stat-card leaderboard-summary-card">
              <p className="eyebrow">Champion Streak</p>
              <strong>{myRank.number_one_weeks ?? 0} weeks</strong>
              <p className="muted">Stay #1 to keep stacking medals.</p>
            </section>
          </div>
        ) : (
          <section className="card stack incentive-card guest-callout">
            <p className="eyebrow">Save Your Spot</p>
            <h2>Guests can practice. Registered players own the board.</h2>
            <p className="muted">Register or login to claim ranks, unlock avatar display, and track your weekly champion streak publicly.</p>
          </section>
        )}

        <div className="results-grid leaderboard-feature-grid">
          <section className="card stack incentive-card">
            <p className="eyebrow">Leaderboard Incentives</p>
            <p className="muted">{incentives?.top_25_profile_picture || "Finish in the top 25 to unlock a profile picture on the board."}</p>
            <p className="muted">{incentives?.number_one_streak || "Hold the #1 position across multiple weeks to earn champion badges."}</p>
            {myRank ? (
              <div className="badge-row">
                <span className={`badge-chip${myRank.profile_picture_unlocked ? " badge-unlocked" : ""}`}>
                  {myRank.profile_picture_unlocked ? "Avatar unlocked" : "Top 25 required for avatar"}
                </span>
                <span className="badge-chip">#1 streak weeks: {myRank.number_one_weeks ?? 0}</span>
              </div>
            ) : null}
            {myRank?.next_incentive ? <p className="muted">Next reward: {myRank.next_incentive}</p> : null}
          </section>
          <section className="card spotlight-card">
            <p className="eyebrow">How To Climb</p>
            <p className="muted">Warm up on easy mixed mode, raise difficulty once you’re consistent, and avoid panic misses late in the round when every streak reset hurts.</p>
          </section>
        </div>

        {error ? <p className="muted">Unable to load leaderboard: {error}</p> : null}
        <div className="results-grid leaderboard-board-grid">
          {renderBoard("Daily", daily)}
          {renderBoard("All-Time", allTime)}
        </div>
      </section>
    </main>
  );
}
