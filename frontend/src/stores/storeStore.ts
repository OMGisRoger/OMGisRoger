import { create } from 'zustand';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface StoreItem {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  icon: string;
  preview_image: string;
  unlock_content: any;
  grade_requirement?: string;
}

interface StoreStore {
  items: StoreItem[];
  isLoading: boolean;
  error: string | null;

  fetchItems: (category?: string) => Promise<void>;
  purchaseItem: (userId: string, itemId: string) => Promise<any>;
}

export const useStoreStore = create<StoreStore>((set) => ({
  items: [],
  isLoading: false,
  error: null,

  fetchItems: async (category) => {
    set({ isLoading: true, error: null });
    try {
      let url = `${API_URL}/api/store`;
      if (category) url += `?category=${category}`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch store items');

      const items = await response.json();
      set({ items, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  purchaseItem: async (userId, itemId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(
        `${API_URL}/api/store/purchase?user_id=${userId}&item_id=${itemId}`,
        { method: 'POST' }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to purchase item');
      }

      const result = await response.json();
      set({ isLoading: false });
      return result;
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
}));
