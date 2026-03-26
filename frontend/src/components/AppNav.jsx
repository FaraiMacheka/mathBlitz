import { NavLink, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

export default function AppNav() {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const profileTarget = user?.username ? `/profile/${user.username}` : "/register";
  const profileLabel = user?.username ? "Profile" : "Profile";

  return (
    <header className="app-nav-wrap">
      <nav className="app-nav">
        <NavLink className={({ isActive }) => `nav-brand${isActive ? " active" : ""}`} to="/">
          Math Blitz
        </NavLink>
        <div className="nav-links">
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/">
            Game
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/leaderboard">
            Leaderboard
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/login">
            Login
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/register">
            Register
          </NavLink>
          <NavLink className={`nav-link${location.pathname === profileTarget ? " active" : ""}`} to={profileTarget}>
            {profileLabel}
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/terms">
            Terms
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/privacy">
            Privacy
          </NavLink>
        </div>
      </nav>
    </header>
  );
}
