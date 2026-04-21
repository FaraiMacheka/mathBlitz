import { create } from "zustand";

const initialState = {
  sessionId: null,
  roomCode: null,
  status: "idle",
  countdown: null,
  currentQuestion: null,
  questionNum: 0,
  myScore: 0,
  myStreak: 0,
  myMultiplier: 1,
  answeredCount: 0,
  secondsRemaining: 60,
  players: [],
  lastResult: null,
};

export const useGameStore = create((set) => ({
  ...initialState,
  setSession: (session) => set((state) => ({ ...state, ...session })),
  setQuestion: (currentQuestion) => set({ currentQuestion, questionNum: currentQuestion?.question_num || 0 }),
  updateScores: (players) => set({ players }),
  setResult: (lastResult) => set({ lastResult }),
  tickTimer: (value) =>
    set((state) => ({
      secondsRemaining: typeof value === "function" ? value(state.secondsRemaining) : value,
    })),
  reset: () => set(initialState),
}));
