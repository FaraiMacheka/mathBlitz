import { create } from "zustand";

export const useAuthStore = create((set) => ({
  token: null,
  user: null,
  isGuest: true,
  setAuth: ({ token, user }) => set({ token, user, isGuest: false }),
  setGuest: (user) => set({ token: null, user, isGuest: true }),
  logout: () => set({ token: null, user: null, isGuest: true }),
}));
