export default function Scoreboard({ players = [] }) {
  return (
    <section className="card">
      <p className="eyebrow">Live Scoreboard</p>
      <div className="score-list">
        {players.map((player, index) => (
          <div className="score-row" key={player.username}>
            <span>{index + 1}</span>
            <span>{player.username}</span>
            <strong>{player.score}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
