import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { MEDAL_COLORS } from '../constants/themes';

interface MedalBadgeProps {
  medal: {
    id: string;
    name: string;
    description: string;
    icon: string;
    tier: string;
    earned?: boolean;
    earned_at?: string;
  };
  size?: 'small' | 'medium' | 'large';
  showDetails?: boolean;
}

export const MedalBadge: React.FC<MedalBadgeProps> = ({ 
  medal, 
  size = 'medium',
  showDetails = false 
}) => {
  const tierColor = MEDAL_COLORS[medal.tier as keyof typeof MEDAL_COLORS] || '#666';
  const isEarned = medal.earned !== false;
  
  const sizes = {
    small: { container: 40, icon: 20 },
    medium: { container: 60, icon: 28 },
    large: { container: 80, icon: 36 },
  };
  
  const currentSize = sizes[size];

  const getIconName = (iconName: string): any => {
    const iconMap: { [key: string]: string } = {
      'play-circle': 'play-circle',
      'film': 'film',
      'help-circle': 'help-circle',
      'check-circle': 'checkmark-circle',
      'tv': 'tv',
      'award': 'ribbon',
      'zap': 'flash',
      'clipboard': 'clipboard',
      'star': 'star',
      'trophy': 'trophy',
      'book-open': 'book',
      'calendar': 'calendar',
      'graduation-cap': 'school',
      'crown': 'crown',
      'brain': 'bulb',
      'flame': 'flame',
      'gem': 'diamond',
    };
    return iconMap[iconName] || 'medal';
  };

  return (
    <View style={styles.container}>
      <View 
        style={[
          styles.badge,
          {
            width: currentSize.container,
            height: currentSize.container,
            backgroundColor: isEarned ? tierColor : '#E5E5E5',
            opacity: isEarned ? 1 : 0.5,
          }
        ]}
      >
        <Ionicons 
          name={getIconName(medal.icon)} 
          size={currentSize.icon} 
          color={isEarned ? '#FFF' : '#999'} 
        />
      </View>
      {showDetails && (
        <View style={styles.details}>
          <Text style={[styles.name, { color: isEarned ? tierColor : '#999' }]} numberOfLines={1}>
            {medal.name}
          </Text>
          <Text style={styles.tier}>{medal.tier.toUpperCase()}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  badge: {
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  details: {
    marginTop: 8,
    alignItems: 'center',
  },
  name: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  tier: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
});
