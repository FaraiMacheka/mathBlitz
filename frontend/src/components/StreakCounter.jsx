export default function StreakCounter({ streak = 0, multiplier = 1 }) {
  return (
    <section className="card stat-card">
      <p className="eyebrow">Streak</p>
      <strong className="stat-value">
        {streak} x{multiplier}
      </strong>
    </section>
  );
}
