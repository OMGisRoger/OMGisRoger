// Theme configurations for the app
export const THEMES = {
  ocean: {
    id: 'ocean',
    name: 'Ocean',
    primary: '#0891B2',
    secondary: '#06B6D4',
    accent: '#22D3EE',
    background: '#F0FDFF',
    cardBackground: '#FFFFFF',
    headerGradient: ['#0891B2', '#06B6D4'],
    text: '#164E63',
    icon: 'water'
  },
  space: {
    id: 'space',
    name: 'Space',
    primary: '#7C3AED',
    secondary: '#8B5CF6',
    accent: '#A78BFA',
    background: '#F5F3FF',
    cardBackground: '#FFFFFF',
    headerGradient: ['#7C3AED', '#8B5CF6'],
    text: '#4C1D95',
    icon: 'rocket'
  },
  jungle: {
    id: 'jungle',
    name: 'Jungle',
    primary: '#059669',
    secondary: '#10B981',
    accent: '#34D399',
    background: '#F0FDF4',
    cardBackground: '#FFFFFF',
    headerGradient: ['#059669', '#10B981'],
    text: '#064E3B',
    icon: 'leaf'
  },
  candy: {
    id: 'candy',
    name: 'Candy',
    primary: '#EC4899',
    secondary: '#F472B6',
    accent: '#F9A8D4',
    background: '#FDF2F8',
    cardBackground: '#FFFFFF',
    headerGradient: ['#EC4899', '#F472B6'],
    text: '#831843',
    icon: 'heart'
  },
  rainbow: {
    id: 'rainbow',
    name: 'Rainbow',
    primary: '#F59E0B',
    secondary: '#FBBF24',
    accent: '#FCD34D',
    background: '#FFFBEB',
    cardBackground: '#FFFFFF',
    headerGradient: ['#F59E0B', '#EC4899', '#8B5CF6'],
    text: '#78350F',
    icon: 'star'
  }
};

export const AVATARS = {
  bear: { id: 'bear', name: 'Bear', icon: 'teddy-bear', color: '#8B4513' },
  cat: { id: 'cat', name: 'Cat', icon: 'cat', color: '#FFA500' },
  dog: { id: 'dog', name: 'Dog', icon: 'dog', color: '#8B4513' },
  lion: { id: 'lion', name: 'Lion', icon: 'lion', color: '#FFD700' },
  rabbit: { id: 'rabbit', name: 'Rabbit', icon: 'rabbit', color: '#D3D3D3' },
  elephant: { id: 'elephant', name: 'Elephant', icon: 'elephant', color: '#808080' },
  unicorn: { id: 'unicorn', name: 'Unicorn', icon: 'unicorn', color: '#FF69B4' },
  dragon: { id: 'dragon', name: 'Dragon', icon: 'dragon', color: '#FF4500' },
};

export const MEDAL_COLORS = {
  bronze: '#CD7F32',
  silver: '#C0C0C0',
  gold: '#FFD700',
  platinum: '#E5E4E2',
};

export type ThemeType = keyof typeof THEMES;
export type AvatarType = keyof typeof AVATARS;
