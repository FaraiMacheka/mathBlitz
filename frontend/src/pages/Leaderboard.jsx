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

  function renderBoard(title, items) {
    return (
      <section className="card">
        <p className="eyebrow">{title}</p>
        <div className="score-list">
          {items.map((item) => {
            const isMe = item.username === playerName;
            return (
              <div className={`score-row leaderboard-row${isMe ? " current-user" : ""}`} key={`${title}-${item.rank}-${item.username}`}>
                <span>#{item.rank}</span>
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
    <main className="page shell leaderboard-page">
      <section className="panel results-panel stack">
        <p className="eyebrow">Leaderboard</p>
        <h1>Top Players</h1>
        <p className="muted">
          {isGuest
            ? "You are currently playing as a guest. Register or login to own your position on the boards and unlock incentives."
            : `Signed in as ${playerName}. Your current ranks and incentive progress are shown below.`}
        </p>
        {myRank ? (
          <div className="results-grid">
            <section className="card stat-card">
              <p className="eyebrow">Daily Rank</p>
              <strong className="stat-value">#{myRank.daily_rank ?? "-"}</strong>
            </section>
            <section className="card stat-card">
              <p className="eyebrow">All-Time Rank</p>
              <strong className="stat-value">#{myRank.all_time_rank ?? "-"}</strong>
            </section>
          </div>
        ) : (
          <section className="card stack incentive-card">
            <p className="eyebrow">Save Your Spot</p>
            <p className="muted">Guest scores are great for practice, but only registered players can own leaderboard ranks, profile pictures, and weekly champion badges.</p>
          </section>
        )}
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
        {error ? <p className="muted">Unable to load leaderboard: {error}</p> : null}
        <div className="results-grid">
          {renderBoard("Daily", daily)}
          {renderBoard("All-Time", allTime)}
        </div>
      </section>
    </main>
  );
}
