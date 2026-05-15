import { Link } from "react-router-dom";

const FEATURES = [
  {
    title: "Live multiplayer rooms",
    body: "Real-time WebSocket rooms. Drop in with a guest name and you are answering questions in seconds.",
  },
  {
    title: "Streak-based scoring",
    body: "Chain correct answers to push your score multiplier from 1× all the way to 3×. One miss and the streak resets.",
  },
  {
    title: "Daily & all-time leaderboards",
    body: "Daily best resets at midnight, all-time best sticks around. Land top 25 daily and you unlock a profile picture slot.",
  },
  {
    title: "Weekly champion badges",
    body: "Hold the #1 spot at the end of the week and a champion badge is added to your profile. Repeatable.",
  },
  {
    title: "Phone-first design",
    body: "Built mobile-first. Loads on a phone browser without an app store, without a download, without an account.",
  },
  {
    title: "Optional account",
    body: "Play as a guest forever, or register with a South African mobile number to save your XP, level, and history.",
  },
];

const STEPS = [
  {
    n: "1",
    title: "Hit Play",
    body: "No signup. Pick a display name and you are in a room.",
  },
  {
    n: "2",
    title: "Answer fast",
    body: "60 seconds of mental math — addition, subtraction, multiplication and division.",
  },
  {
    n: "3",
    title: "Climb the board",
    body: "Stack streaks to multiply your score. Top the daily leaderboard for badges and bragging rights.",
  },
];

const SCORING_ROWS = [
  { streak: "1 – 4", points: "10 pts", multiplier: "× 1.0" },
  { streak: "5 – 9", points: "15 pts", multiplier: "× 1.5" },
  { streak: "10 – 19", points: "20 pts", multiplier: "× 2.0" },
  { streak: "20 +", points: "30 pts", multiplier: "× 3.0" },
];

const FAQ = [
  {
    q: "Is Math Blitz free to play?",
    a: "Yes. Math Blitz is free, browser-based, and you do not need to download an app. Guests can play unlimited rounds without an account.",
  },
  {
    q: "Do I need to register or sign up?",
    a: "No. Hit Play, choose a display name, and you are in a room. Registration is optional and only needed if you want a saved profile, persistent XP, and a permanent spot on the leaderboard.",
  },
  {
    q: "What devices does Math Blitz work on?",
    a: "Any modern browser on phone, tablet or laptop. The interface is built mobile-first so it works well on a typical South African handset over 4G.",
  },
  {
    q: "How is the score calculated?",
    a: "Each correct answer earns base points multiplied by your current streak tier. Streaks of 5+ push to 1.5×, 10+ to 2.0×, and 20+ to 3.0×. A wrong answer drops the streak back to zero. The winner of a round also earns 50 bonus XP.",
  },
  {
    q: "Can I play head-to-head with a friend?",
    a: "Yes. Create a room and share the room code — anyone with the link can join, guest or registered.",
  },
  {
    q: "Is my data safe?",
    a: "We only store what you give us during registration (a mobile number and password hash) plus your game results. See the Privacy page for full details.",
  },
];

export default function LandingPage() {
  return (
    <main className="page landing">
      <section className="landing-hero">
        <p className="eyebrow">Live multiplayer · Free · No download</p>
        <h1 className="landing-h1">
          Live 1v1 mental math battles.
          <span className="landing-h1-accent"> Beat the clock. Beat your mates.</span>
        </h1>
        <p className="landing-sub">
          60-second rounds of head-to-head mental math, built for South African players. Climb the
          daily leaderboard from your phone. No download, no signup.
        </p>
        <div className="landing-cta-row">
          <Link className="button landing-cta-primary" to="/play">
            Play Now — No Signup
          </Link>
          <Link className="button button-secondary" to="/leaderboard">
            View Leaderboard
          </Link>
        </div>
        <ul className="landing-trust">
          <li>60-second rounds</li>
          <li>Streak multipliers up to 3×</li>
          <li>Daily &amp; all-time leaderboards</li>
          <li>Works on any phone browser</li>
        </ul>
      </section>

      <section className="landing-section" aria-labelledby="how-it-works">
        <p className="eyebrow">How It Works</p>
        <h2 id="how-it-works">From homepage to playing in under 10 seconds</h2>
        <ol className="landing-steps">
          {STEPS.map((step) => (
            <li key={step.n} className="landing-step">
              <span className="landing-step-n" aria-hidden="true">
                {step.n}
              </span>
              <h3>{step.title}</h3>
              <p className="muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section" aria-labelledby="features">
        <p className="eyebrow">Features</p>
        <h2 id="features">Everything you need to actually compete</h2>
        <div className="landing-feature-grid">
          {FEATURES.map((feature) => (
            <article key={feature.title} className="landing-feature">
              <h3>{feature.title}</h3>
              <p className="muted">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section" aria-labelledby="scoring">
        <p className="eyebrow">The Scoring</p>
        <h2 id="scoring">Transparent. Streaks are everything.</h2>
        <p className="muted landing-scoring-intro">
          Math Blitz rewards a clean run of correct answers. The longer your streak, the bigger
          each point becomes — but one wrong answer drops you straight back to base.
        </p>
        <div className="landing-scoring">
          <div className="landing-scoring-head">
            <span>Streak</span>
            <span>Base points</span>
            <span>Multiplier</span>
          </div>
          {SCORING_ROWS.map((row) => (
            <div key={row.streak} className="landing-scoring-row">
              <span>{row.streak}</span>
              <span>{row.points}</span>
              <span className="landing-scoring-multiplier">{row.multiplier}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section landing-local" aria-labelledby="local">
        <p className="eyebrow">Built in SA, for SA</p>
        <h2 id="local">A mental math game that respects your data and your bandwidth</h2>
        <p className="muted">
          Math Blitz is built mobile-first for South African network conditions. Pages load fast on
          4G, the game runs entirely in the browser, and registration uses a +27 mobile number — no
          email funnel, no app store install, no surprise charges.
        </p>
      </section>

      <section className="landing-section" aria-labelledby="faq">
        <p className="eyebrow">FAQ</p>
        <h2 id="faq">Common questions</h2>
        <div className="landing-faq">
          {FAQ.map((item) => (
            <details key={item.q} className="landing-faq-item">
              <summary>{item.q}</summary>
              <p className="muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="landing-final-cta" aria-labelledby="final-cta">
        <h2 id="final-cta">Ready to test your speed?</h2>
        <p className="muted">
          One click, no signup. Be answering your first question in under 10 seconds.
        </p>
        <Link className="button landing-cta-primary" to="/play">
          Play Math Blitz Now
        </Link>
      </section>
    </main>
  );
}
