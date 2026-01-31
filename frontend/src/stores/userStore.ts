import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface VideoSettings {
  short_video_limit: number;
  long_video_limit: number;
}

interface Statistics {
  total_videos_watched: number;
  total_quizzes_taken: number;
  correct_answers: number;
  total_answers: number;
  streak_days: number;
  last_active_date: string | null;
  subjects_completed: string[];
  total_time_watched: number;
}

interface Medal {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: string;
  earned_at?: string;
}

interface User {
  id: string;
  name: string;
  avatar: string;
  age: number;
  grade: string;
  theme: string;
  selected_subjects: string[];
  video_settings: VideoSettings;
  statistics: Statistics;
  medals: Medal[];
  store_purchases: string[];
  coins: number;
}

interface UserStore {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  watchedVideos: string[];
  
  createUser: (userData: { name: string; age: number; grade: string; avatar?: string; theme?: string }) => Promise<void>;
  loadUser: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  addWatchedVideo: (videoId: string) => void;
  clearWatchedVideos: () => void;
  shouldShowQuiz: (videoDuration: number) => boolean;
  logout: () => Promise<void>;
}

export const useUserStore = create<UserStore>((set, get) => ({
  user: null,
  isLoading: false,
  error: null,
  watchedVideos: [],

  createUser: async (userData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${API_URL}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      
      if (!response.ok) throw new Error('Failed to create user');
      
      const user = await response.json();
      await AsyncStorage.setItem('userId', user.id);
      set({ user, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  loadUser: async () => {
    set({ isLoading: true, error: null });
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (!userId) {
        set({ isLoading: false });
        return;
      }

      const response = await fetch(`${API_URL}/api/users/${userId}`);
      if (!response.ok) {
        await AsyncStorage.removeItem('userId');
        set({ isLoading: false });
        return;
      }

      const user = await response.json();
      set({ user, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  updateUser: async (updates) => {
    const { user } = get();
    if (!user) return;

    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${API_URL}/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!response.ok) throw new Error('Failed to update user');

      const updatedUser = await response.json();
      set({ user: updatedUser, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  addWatchedVideo: (videoId) => {
    const { watchedVideos } = get();
    if (!watchedVideos.includes(videoId)) {
      set({ watchedVideos: [...watchedVideos, videoId] });
    }
  },

  clearWatchedVideos: () => {
    set({ watchedVideos: [] });
  },

  shouldShowQuiz: (videoDuration) => {
    const { user, watchedVideos } = get();
    if (!user) return false;

    const settings = user.video_settings;
    const shortLimit = settings?.short_video_limit || 5;
    const longLimit = settings?.long_video_limit || 3;

    // Count short and long videos
    const shortVideos = watchedVideos.length; // For simplicity, we track count only
    
    // Smart balance: if video is short (<30s), use short limit, else use long limit
    // We'll use a weighted approach
    const currentCount = watchedVideos.length;
    const threshold = videoDuration <= 30 ? shortLimit : longLimit;
    
    return currentCount >= threshold;
  },

  logout: async () => {
    await AsyncStorage.removeItem('userId');
    set({ user: null, watchedVideos: [] });
  },
}));
