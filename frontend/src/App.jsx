import { Navigate, Route, Routes } from "react-router-dom";
import AppNav from "./components/AppNav";
import GamePage from "./pages/Game";
import LeaderboardPage from "./pages/Leaderboard";
import LoginPage from "./pages/Login";
import PrivacyPage from "./pages/Privacy";
import ProfilePage from "./pages/Profile";
import RegisterPage from "./pages/Register";
import ResultsPage from "./pages/Results";
import TermsPage from "./pages/Terms";

export default function App() {
  return (
    <>
      <AppNav />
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
