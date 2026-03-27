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
  incorrectCount: 0,
  bestStreak: 0,
  lastAnswerResult: null,
  incorrectAnswers: [],
  secondsRemaining: 60,
  players: [],
};

export const useGameStore = create((set) => ({
  ...initialState,
  setSession: (session) => set((state) => ({ ...state, ...session })),
  setQuestion: (currentQuestion) => set({ currentQuestion, questionNum: currentQuestion?.question_num || 0 }),
  setAnswerResult: (result) =>
    set((state) => ({
      lastAnswerResult: result,
      incorrectCount: result?.incorrectCount ?? state.incorrectCount,
      bestStreak: result?.bestStreak ?? state.bestStreak,
      incorrectAnswers: result?.correct
        ? state.incorrectAnswers
        : [
            ...state.incorrectAnswers,
            {
              question: result?.question,
              submittedAnswer: result?.submittedAnswer,
              correctAnswer: result?.correctAnswer,
            },
          ].slice(-8),
    })),
  updateScores: (players) => set({ players }),
  tickTimer: (value) =>
    set((state) => ({
      secondsRemaining: typeof value === "function" ? value(state.secondsRemaining) : value,
    })),
  reset: () => set(initialState),
}));
