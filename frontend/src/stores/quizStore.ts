import { create } from 'zustand';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation: string;
  difficulty: string;
}

interface Quiz {
  id: string;
  video_ids: string[];
  questions: QuizQuestion[];
  grade: string;
  subject: string;
}

interface QuizResult {
  id: string;
  user_id: string;
  quiz_id: string;
  score: number;
  total_questions: number;
  correct_answers: number[];
  earned_coins: number;
  earned_medals: any[];
  questions: QuizQuestion[];
  user_answers: number[];
  percentage: number;
}

interface QuizStore {
  currentQuiz: Quiz | null;
  quizResult: QuizResult | null;
  isLoading: boolean;
  error: string | null;

  generateQuiz: (userId: string, videoIds: string[]) => Promise<Quiz | null>;
  submitQuiz: (userId: string, quizId: string, answers: number[]) => Promise<QuizResult | null>;
  clearQuiz: () => void;
}

export const useQuizStore = create<QuizStore>((set, get) => ({
  currentQuiz: null,
  quizResult: null,
  isLoading: false,
  error: null,

  generateQuiz: async (userId, videoIds) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${API_URL}/api/quiz/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, video_ids: videoIds }),
      });

      if (!response.ok) throw new Error('Failed to generate quiz');

      const quiz = await response.json();
      set({ currentQuiz: quiz, isLoading: false, quizResult: null });
      return quiz;
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      return null;
    }
  },

  submitQuiz: async (userId, quizId, answers) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${API_URL}/api/quiz/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          quiz_id: quizId,
          answers,
        }),
      });

      if (!response.ok) throw new Error('Failed to submit quiz');

      const result = await response.json();
      set({ quizResult: result, isLoading: false });
      return result;
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      return null;
    }
  },

  clearQuiz: () => {
    set({ currentQuiz: null, quizResult: null, error: null });
  },
}));
