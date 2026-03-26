import { create } from "zustand";

const STORAGE_KEY = "mathblitz-auth";

function loadStoredAuth() {
  if (typeof window === "undefined") {
    return { token: null, user: null, isGuest: true };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { token: null, user: null, isGuest: true };
    }

    const parsed = JSON.parse(raw);
    return {
      token: parsed.token || null,
      user: parsed.user || null,
      isGuest: parsed.user ? Boolean(parsed.isGuest) : true,
    };
  } catch {
    return { token: null, user: null, isGuest: true };
  }
}

function persistAuth(snapshot) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage failures in dev or privacy mode
  }
}

const initialState = loadStoredAuth();

export function getStoredAuthToken() {
  return loadStoredAuth().token;
}

export const useAuthStore = create((set) => ({
  token: initialState.token,
  user: initialState.user,
  isGuest: initialState.isGuest,
  setAuth: ({ token, user }) => {
    const nextState = { token, user, isGuest: false };
    persistAuth(nextState);
    set(nextState);
  },
  setGuest: (user) => {
    const nextState = { token: null, user, isGuest: true };
    persistAuth(nextState);
    set(nextState);
  },
  logout: () => {
    const nextState = { token: null, user: null, isGuest: true };
    persistAuth(nextState);
    set(nextState);
  },
}));
