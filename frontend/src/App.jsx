import { useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import AppNav from "./components/AppNav";
import GamePage from "./pages/Game";
import LeaderboardPage from "./pages/Leaderboard";
import LoginPage from "./pages/Login";
import PrivacyPage from "./pages/Privacy";
import ProfilePage from "./pages/Profile";
import RegisterPage from "./pages/Register";
import ResultsPage from "./pages/Results";
import TermsPage from "./pages/Terms";

function AppFrame() {
  const location = useLocation();
  const navigate = useNavigate();
  const redirectedRef = useRef(false);
  const isNative = Capacitor.isNativePlatform();
  const hideNav = isNative && (location.pathname === "/" || location.pathname.startsWith("/game") || location.pathname.startsWith("/results"));

  useEffect(() => {
    if (!isNative || redirectedRef.current) {
      return;
    }

    redirectedRef.current = true;
    if (location.pathname !== "/" && !location.pathname.startsWith("/game")) {
      navigate("/", { replace: true });
    }
  }, [isNative, location.pathname, navigate]);

  return (
    <>
      {!hideNav ? <AppNav /> : null}
      <Routes>
        <Route path="/" element={<GamePage />} />
        <Route path="/game" element={<GamePage />} />
        <Route path="/game/:roomCode" element={<GamePage />} />
        <Route path="/results/:id" element={<ResultsPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/profile/:user" element={<ProfilePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return <AppFrame />;
}
