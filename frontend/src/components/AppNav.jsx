import { NavLink, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

export default function AppNav() {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const logout = useAuthStore((state) => state.logout);
  const profileTarget = user?.username ? `/profile/${user.username}` : "/register";

  return (
    <header className="app-nav-wrap">
      <nav className="app-nav">
        <NavLink className={({ isActive }) => `nav-brand${isActive ? " active" : ""}`} to="/">
          Math Blitz
        </NavLink>
        <div className="nav-links">
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/play">
            Game
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/leaderboard">
            Leaderboard
          </NavLink>
          {isGuest ? (
            <>
              <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/login">
                Login
              </NavLink>
              <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/register">
                Register
              </NavLink>
            </>
          ) : (
            <button className="nav-link nav-button" type="button" onClick={logout}>
              Logout
            </button>
          )}
          <NavLink className={`nav-link${location.pathname === profileTarget ? " active" : ""}`} to={profileTarget}>
            Profile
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
