export default function Timer({ secondsRemaining = 60 }) {
  const tone = secondsRemaining <= 10 ? "danger" : secondsRemaining <= 20 ? "warn" : "safe";

  return (
    <section className={`card stat-card timer-card timer-${tone}`}>
      <p className="eyebrow">Time Left</p>
      <strong className="stat-value">{secondsRemaining}s</strong>
    </section>
  );
}
