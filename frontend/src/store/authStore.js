import { create } from "zustand";
import { SecureStoragePlugin } from "capacitor-secure-storage-plugin";

const STORAGE_KEY = "mathblitz-auth";
const emptySnapshot = { token: null, user: null, isGuest: true };
let cachedSnapshot = { ...emptySnapshot };

function normalizeSnapshot(value) {
  return {
    token: value?.token || null,
    user: value?.user || null,
    isGuest: value?.user ? Boolean(value?.isGuest) : true,
  };
}

async function readSnapshot() {
  try {
    const result = await SecureStoragePlugin.get({ key: STORAGE_KEY });
    return normalizeSnapshot(JSON.parse(result.value));
  } catch {
    return { ...emptySnapshot };
  }
}

async function writeSnapshot(snapshot) {
  try {
    await SecureStoragePlugin.set({ key: STORAGE_KEY, value: JSON.stringify(snapshot) });
  } catch {
    // ignore storage failures during local dev or unsupported environments
  }
}

async function clearSnapshot() {
  try {
    await SecureStoragePlugin.remove({ key: STORAGE_KEY });
  } catch {
    // ignore storage failures during local dev or unsupported environments
  }
}

export function getStoredAuthToken() {
  return cachedSnapshot.token;
}

export async function hydrateAuthStore() {
  const snapshot = await readSnapshot();
  cachedSnapshot = snapshot;
  useAuthStore.setState({ ...snapshot, hydrated: true });
  return snapshot;
}

export const useAuthStore = create((set) => ({
  ...emptySnapshot,
  hydrated: false,
  setAuth: ({ token, user }) => {
    const nextState = { token, user, isGuest: false, hydrated: true };
    cachedSnapshot = normalizeSnapshot(nextState);
    void writeSnapshot(cachedSnapshot);
    set(nextState);
  },
  setGuest: (user) => {
    const nextState = { token: null, user, isGuest: true, hydrated: true };
    cachedSnapshot = normalizeSnapshot(nextState);
    void writeSnapshot(cachedSnapshot);
    set(nextState);
  },
  logout: () => {
    cachedSnapshot = { ...emptySnapshot };
    void clearSnapshot();
    set({ ...emptySnapshot, hydrated: true });
  },
}));
