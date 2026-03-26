import { Link } from "react-router-dom";

export default function TermsPage() {
  return (
    <main className="page shell legal-page">
      <section className="panel legal-panel stack">
        <p className="eyebrow">Terms & Conditions</p>
        <h1>Math Blitz Terms</h1>
        <p className="muted">These terms govern guest play, account registration, and use of Math Blitz.</p>
        <p>You may use Math Blitz for personal gameplay and friendly competition. You must not abuse, disrupt, reverse engineer, or automate gameplay in ways that harm other players or the service.</p>
        <p>If you register, you are responsible for keeping your account details secure and for all activity performed under your account.</p>
        <p>We may suspend or remove access for cheating, abusive conduct, or attempts to compromise the game or other players.</p>
        <p>Math Blitz is provided as-is during this stage of development. Features, scoring, and availability may change as the product evolves.</p>
        <Link className="button" to="/register">
          Back To Registration
        </Link>
      </section>
    </main>
  );
}
