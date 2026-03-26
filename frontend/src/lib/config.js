function normalizeHostUrl(value, fallback) {
  const raw = value || fallback;
  try {
    const url = new URL(raw);
    if (typeof window !== "undefined" && url.hostname === "localhost") {
      url.hostname = window.location.hostname || "127.0.0.1";
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return raw;
  }
}

export const API_URL = normalizeHostUrl(import.meta.env.VITE_API_URL, "http://127.0.0.1:8011/api/v1");
export const WS_URL = normalizeHostUrl(import.meta.env.VITE_WS_URL, "ws://127.0.0.1:8011/ws");

export function getResolvedWebSocketUrl(roomCode, token) {
  if (!roomCode) {
    return null;
  }
  return `${WS_URL}/game/${roomCode}${token ? `?token=${token}` : ""}`;
}
