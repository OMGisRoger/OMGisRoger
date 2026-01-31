import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEMES } from '../constants/themes';

const { width } = Dimensions.get('window');

interface Video {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  duration: number;
  subject: string;
  view_count: number;
}

interface VideoCardProps {
  video: Video;
  theme: keyof typeof THEMES;
  onPress: () => void;
  medals?: any[];
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, theme, onPress, medals = [] }) => {
  const currentTheme = THEMES[theme] || THEMES.ocean;
  
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <TouchableOpacity style={[styles.card, { backgroundColor: currentTheme.cardBackground }]} onPress={onPress}>
      <View style={styles.thumbnailContainer}>
        <Image source={{ uri: video.thumbnail }} style={styles.thumbnail} />
        <View style={[styles.durationBadge, { backgroundColor: currentTheme.primary }]}>
          <Text style={styles.durationText}>{formatDuration(video.duration)}</Text>
        </View>
        {medals.length > 0 && (
          <View style={styles.medalContainer}>
            {medals.slice(0, 3).map((medal, index) => (
              <View
                key={medal.id}
                style={[
                  styles.medalBadge,
                  { backgroundColor: getMedalColor(medal.tier), marginLeft: index > 0 ? -8 : 0 }
                ]}
              >
                <Ionicons name="medal" size={12} color="#FFF" />
              </View>
            ))}
          </View>
        )}
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { color: currentTheme.text }]} numberOfLines={2}>
          {video.title}
        </Text>
        <View style={styles.metaRow}>
          <View style={[styles.subjectBadge, { backgroundColor: currentTheme.accent + '30' }]}>
            <Text style={[styles.subjectText, { color: currentTheme.primary }]}>
              {video.subject.replace(/_/g, ' ')}
            </Text>
          </View>
          <View style={styles.viewsContainer}>
            <Ionicons name="eye-outline" size={14} color="#666" />
            <Text style={styles.viewsText}>{video.view_count}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const getMedalColor = (tier: string) => {
  switch (tier) {
    case 'bronze': return '#CD7F32';
    case 'silver': return '#C0C0C0';
    case 'gold': return '#FFD700';
    case 'platinum': return '#E5E4E2';
    default: return '#666';
  }
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  thumbnailContainer: {
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: 180,
    backgroundColor: '#E5E5E5',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  durationText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  medalContainer: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
  },
  medalBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  content: {
    padding: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subjectBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  subjectText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  viewsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewsText: {
    fontSize: 12,
    color: '#666',
  },
});
