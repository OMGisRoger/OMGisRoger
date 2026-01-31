import { create } from 'zustand';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface Video {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  video_url: string;
  duration: number;
  subject: string;
  grade_levels: string[];
  tags: string[];
  view_count: number;
}

interface VideoStore {
  videos: Video[];
  currentVideo: Video | null;
  isLoading: boolean;
  error: string | null;

  fetchVideos: (grade?: string, subject?: string) => Promise<void>;
  getVideo: (videoId: string) => Promise<Video | null>;
  recordWatch: (videoId: string, userId: string) => Promise<any>;
  setCurrentVideo: (video: Video | null) => void;
}

export const useVideoStore = create<VideoStore>((set, get) => ({
  videos: [],
  currentVideo: null,
  isLoading: false,
  error: null,

  fetchVideos: async (grade, subject) => {
    set({ isLoading: true, error: null });
    try {
      let url = `${API_URL}/api/videos`;
      const params = new URLSearchParams();
      if (grade) params.append('grade', grade);
      if (subject) params.append('subject', subject);
      if (params.toString()) url += `?${params.toString()}`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch videos');

      const videos = await response.json();
      set({ videos, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  getVideo: async (videoId) => {
    try {
      const response = await fetch(`${API_URL}/api/videos/${videoId}`);
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  },

  recordWatch: async (videoId, userId) => {
    try {
      const response = await fetch(`${API_URL}/api/videos/${videoId}/watch?user_id=${userId}`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to record watch');
      return await response.json();
    } catch (error) {
      console.error('Error recording watch:', error);
      return null;
    }
  },

  setCurrentVideo: (video) => {
    set({ currentVideo: video });
  },
}));
