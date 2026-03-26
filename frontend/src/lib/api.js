import { API_URL } from "./config";
import { getStoredAuthToken } from "../store/authStore";

async function request(path, options = {}) {
  const token = getStoredAuthToken();
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed: ${response.status}`;
    try {
      const errorBody = await response.json();
      message = errorBody.detail || message;
    } catch {
      // keep default
    }
    throw new Error(message);
  }

  return response.json();
}

export function registerUser(payload) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser() {
  return request("/auth/me");
}

export function createGame(payload) {
  return request("/game/create", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function joinGame(roomCode) {
  return request(`/game/join/${roomCode}`);
}

export function getSessionResult(sessionId) {
  return request(`/game/session/${sessionId}`);
}

export function getDailyLeaderboard() {
  return request("/leaderboard/daily");
}

export function getAllTimeLeaderboard() {
  return request("/leaderboard/all-time");
}

export function getMyRank() {
  return request("/leaderboard/me/rank");
}

export function getProfile(username) {
  return request(`/profile/${username}`);
}

export function getMyHistory(limit = 10) {
  return request(`/profile/me/history?limit=${limit}`);
}
