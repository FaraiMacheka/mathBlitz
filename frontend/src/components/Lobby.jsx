import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { createGame, registerUser } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useGameStore } from "../store/gameStore";

export default function Lobby() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const setGuest = useAuthStore((state) => state.setGuest);
  const setSession = useGameStore((state) => state.setSession);
  const [username, setUsername] = useState("GuestPlayer");
  const [email, setEmail] = useState("player@mathblitz.dev");
  const [status, setStatus] = useState("Jump into a room as a guest, or register if you want leaderboard identity later.");
  const [loading, setLoading] = useState(false);

  async function startRoom() {
    const session = await createGame({ mode: "multiplayer", operation: "mixed", difficulty: "medium" });
    setSession({
      sessionId: session.session_id,
      roomCode: session.room_code,
      status: "lobby",
      players: session.players || [],
      currentQuestion: session.current_question || null,
    });
    navigate(`/game/${session.room_code}`);
  }

  async function handleGuestStart(event) {
    event.preventDefault();
    setLoading(true);
    setStatus("Creating guest room...");

    try {
      setGuest({ username: username || "Guest", email: null });
      await startRoom();
    } catch (error) {
      setStatus(`Unable to start guest game: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisteredStart() {
    setLoading(true);
    setStatus("Registering player and creating room...");

    try {
      const auth = await registerUser({ username, email, password: "dev-password" });
      setAuth({ token: auth.access_token, user: auth.user });
      await startRoom();
    } catch (error) {
      setStatus(`Unable to register: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel lobby-panel">
      <p className="eyebrow">Lobby</p>
      <h1>Math Blitz</h1>
      <p className="muted">Anyone can play instantly. Register only if you want saved identity, leaderboard access, or hosted-room features later.</p>
      <form className="stack" onSubmit={handleGuestStart}>
        <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Display name" />
        <button className="button" type="submit" disabled={loading}>
          {loading ? "Starting..." : "Play As Guest"}
        </button>
      </form>
      <section className="card">
        <p className="eyebrow">Optional Registration</p>
        <div className="stack">
          <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" type="email" />
          <button className="button button-secondary" type="button" onClick={handleRegisteredStart} disabled={loading}>
            Register And Create Room
          </button>
        </div>
      </section>
      <p className="muted">{status}</p>
      <Link className="button button-secondary" to="/leaderboard">
        View Leaderboard
      </Link>
    </section>
  );
}
