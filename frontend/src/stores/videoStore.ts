import { create } from 'zustand';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface Video {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  video_url: string;
  duration: number;
  category: string;
  subject?: string;  // Legacy support
  grade_levels: string[];
  tags: string[];
  recommendation_score?: number;
}

interface EngagementData {
  video_id: string;
  category: string;
  watch_time: number;
  completed: boolean;
  liked?: boolean;
  replayed?: boolean;
}

interface VideoStore {
  videos: Video[];
  currentVideo: Video | null;
  isLoading: boolean;
  error: string | null;

  fetchVideos: (grade?: string, category?: string) => Promise<void>;
  fetchFeed: (userId: string, limit?: number) => Promise<void>;
  getVideo: (videoId: string) => Promise<Video | null>;
  trackEngagement: (userId: string, engagement: EngagementData) => Promise<any>;
  setCurrentVideo: (video: Video | null) => void;
}

export const useVideoStore = create<VideoStore>((set, get) => ({
  videos: [],
  currentVideo: null,
  isLoading: false,
  error: null,

  fetchVideos: async (grade, category) => {
    set({ isLoading: true, error: null });
    try {
      let url = `${API_URL}/api/videos`;
      const params = new URLSearchParams();
      if (grade) params.append('grade', grade);
      if (category) params.append('category', category);
      if (params.toString()) url += `?${params.toString()}`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch videos');

      const videos = await response.json();
      set({ videos, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  fetchFeed: async (userId, limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${API_URL}/api/videos/feed/${userId}?limit=${limit}`);
      if (!response.ok) throw new Error('Failed to fetch feed');

      const videos = await response.json();
      set({ videos, isLoading: false });
    } catch (error: any) {
      console.error('Error fetching feed:', error);
      // Fallback to regular videos
      const { fetchVideos } = get();
      await fetchVideos();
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

  trackEngagement: async (userId, engagement) => {
    try {
      const response = await fetch(`${API_URL}/api/videos/engagement?user_id=${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(engagement),
      });
      if (!response.ok) throw new Error('Failed to track engagement');
      return await response.json();
    } catch (error) {
      console.error('Error tracking engagement:', error);
      return null;
    }
  },

  setCurrentVideo: (video) => {
    set({ currentVideo: video });
  },
}));
