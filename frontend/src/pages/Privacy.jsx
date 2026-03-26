import { Link } from "react-router-dom";

export default function PrivacyPage() {
  return (
    <main className="page shell legal-page">
      <section className="panel legal-panel stack">
        <p className="eyebrow">Privacy Policy</p>
        <h1>Math Blitz Privacy</h1>
        <p className="muted">This page explains what information we collect and how we use it.</p>
        <p>Guests can play without creating a full account. If you register, we currently collect your username, mobile number, and password for account access and future player identity features.</p>
        <p>We use your information to provide gameplay features, account access, leaderboard identity, and service improvements.</p>
        <p>We do not ask for more personal information than is needed for the current product experience. Additional verification features may be added later.</p>
        <p>If the data practices change in a significant way, the policy should be updated before those changes go live.</p>
        <Link className="button" to="/register">
          Back To Registration
        </Link>
      </section>
    </main>
  );
}
