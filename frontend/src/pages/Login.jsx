import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../lib/api";
import { useAuthStore } from "../store/authStore";

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("Login with your mobile number if you already registered.");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setStatus("Signing in...");

    try {
      const auth = await loginUser({ mobile_number: mobileNumber, password });
      setAuth({ token: auth.access_token, user: auth.user });
      setStatus(`Welcome back, ${auth.user.username}. Redirecting to the game...`);
      window.setTimeout(() => navigate("/"), 600);
    } catch (error) {
      setStatus(`Unable to login: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page shell">
      <section className="panel auth-panel">
        <p className="eyebrow">Login</p>
        <h1>Welcome Back</h1>
        <p className="muted">Use your mobile number and password to continue with your saved identity.</p>
        <form className="stack" onSubmit={handleSubmit}>
          <input value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} placeholder="Mobile number" type="tel" required />
          <div className="password-row">
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              type={showPassword ? "text" : "password"}
              required
            />
            <button className="button button-secondary" type="button" onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <button className="button" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
        <p className="muted">{status}</p>
      </section>
    </main>
  );
}
