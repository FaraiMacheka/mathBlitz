import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="page shell">
      <section className="panel" style={{ maxWidth: 560, textAlign: "center" }}>
        <p className="eyebrow">404</p>
        <h1 style={{ fontSize: "clamp(40px, 6vw, 64px)", margin: "0 0 12px" }}>
          We couldn&apos;t find that page
        </h1>
        <p className="muted" style={{ marginBottom: 20 }}>
          The link might be old, the room code might have expired, or the path could simply be wrong.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link className="button" to="/">
            Back to Math Blitz
          </Link>
          <Link className="button button-secondary" to="/play">
            Start a new game
          </Link>
        </div>
      </section>
    </main>
  );
}
