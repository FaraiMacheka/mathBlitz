import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../lib/api";
import { useAuthStore } from "../store/authStore";

function normalizeMobileNumber(value) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("27") && digits.length === 11) {
    return `+${digits}`;
  }
  if (digits.startsWith("0") && digits.length === 10) {
    return `+27${digits.slice(1)}`;
  }
  if (digits.length === 9) {
    return `+27${digits}`;
  }
  return value;
}

function isValidSouthAfricanMobileNumber(value) {
  return /^\+27\d{9}$/.test(normalizeMobileNumber(value));
}

function evaluatePassword(password) {
  const rules = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(rules).filter(Boolean).length;
  const label = score <= 2 ? "Weak" : score <= 4 ? "Medium" : "Strong";
  return { rules, score, label };
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [username, setUsername] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [status, setStatus] = useState("Create an account to save your identity for leaderboards and hosted rooms.");
  const [loading, setLoading] = useState(false);

  const passwordCheck = useMemo(() => evaluatePassword(password), [password]);
  const canSubmit =
    username.trim().length >= 3 &&
    isValidSouthAfricanMobileNumber(mobileNumber) &&
    passwordCheck.score === 5 &&
    acceptedTerms &&
    acceptedPrivacy;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) {
      setStatus("Please complete the mobile number, password, and consent requirements before registering.");
      return;
    }

    setLoading(true);
    setStatus("Creating account...");

    try {
      const auth = await registerUser({
        username,
        mobile_number: normalizeMobileNumber(mobileNumber),
        password,
        accepted_terms: acceptedTerms,
        accepted_privacy: acceptedPrivacy,
      });
      setAuth({ token: auth.access_token, user: auth.user });
      setStatus(`Account created for ${auth.user.username}. Redirecting back to the game...`);
      window.setTimeout(() => navigate("/"), 600);
    } catch (error) {
      setStatus(`Unable to create account: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page shell">
      <section className="panel auth-panel">
        <p className="eyebrow">Register</p>
        <h1>Create Account</h1>
        <p className="muted">Registration is optional. Use it when you want a saved identity for leaderboard and room features.</p>
        <form className="stack" onSubmit={handleSubmit}>
          <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Username" required />
          <input
            value={mobileNumber}
            onChange={(event) => setMobileNumber(event.target.value)}
            placeholder="Mobile number"
            type="tel"
            inputMode="tel"
            required
          />
          <div className="muted">
            Normalized: {normalizeMobileNumber(mobileNumber || "0712345678")}
            {mobileNumber && !isValidSouthAfricanMobileNumber(mobileNumber) ? " • Enter a valid South African mobile number" : ""}
          </div>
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
          <div className="password-meter">
            <div className={`password-bar strength-${passwordCheck.score}`}></div>
          </div>
          <div className="muted">Password strength: {passwordCheck.label}</div>
          <div className="rule-list">
            <span className={passwordCheck.rules.length ? "rule-ok" : "rule-pending"}>8+ characters</span>
            <span className={passwordCheck.rules.upper ? "rule-ok" : "rule-pending"}>Uppercase letter</span>
            <span className={passwordCheck.rules.lower ? "rule-ok" : "rule-pending"}>Lowercase letter</span>
            <span className={passwordCheck.rules.number ? "rule-ok" : "rule-pending"}>Number</span>
            <span className={passwordCheck.rules.special ? "rule-ok" : "rule-pending"}>Special character</span>
          </div>
          <label className="consent-row">
            <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
            <span>
              I agree to the <Link to="/terms">Terms & Conditions</Link>
            </span>
          </label>
          <label className="consent-row">
            <input type="checkbox" checked={acceptedPrivacy} onChange={(event) => setAcceptedPrivacy(event.target.checked)} />
            <span>
              I agree to the <Link to="/privacy">Privacy Policy</Link>
            </span>
          </label>
          <button className="button" type="submit" disabled={loading || !canSubmit}>
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>
        <p className="muted">{status}</p>
      </section>
    </main>
  );
}
