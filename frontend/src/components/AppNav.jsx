import { NavLink, useLocation } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { useAuthStore } from "../store/authStore";

export default function AppNav() {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const logout = useAuthStore((state) => state.logout);
  const profileTarget = user?.username ? `/profile/${user.username}` : "/register";
  const isNative = Capacitor.isNativePlatform();

  return (
    <header className={`app-nav-wrap${isNative ? " native-nav-wrap" : ""}`}>
      <nav className={`app-nav${isNative ? " native-nav" : ""}`}>
        <div className="brand-block">
          <NavLink className={({ isActive }) => `nav-brand${isActive ? " active" : ""}`} to="/">
            <span className="brand-mark">MB</span>
            <span className="brand-copy">
              <strong>Math Blitz</strong>
              <small>{isNative ? "Tap fast. Think faster." : "Fast mental math, instant competition."}</small>
            </span>
          </NavLink>
        </div>
        <div className="nav-links">
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/">
            Game
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} to="/leaderboard">
            Board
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
        </div>
        <div className="nav-status">
          <span className={`status-dot${isGuest ? " guest" : " live"}`}></span>
          <span>{isGuest ? "Guest mode" : `${user?.username} signed in`}</span>
        </div>
      </nav>
    </header>
  );
}
