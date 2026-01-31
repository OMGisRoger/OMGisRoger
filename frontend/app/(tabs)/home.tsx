import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../src/stores/userStore';
import { useVideoStore } from '../../src/stores/videoStore';
import { THEMES } from '../../src/constants/themes';
import { VideoCard } from '../../src/components/VideoCard';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useUserStore();
  const { videos, fetchVideos, isLoading } = useVideoStore();
  const [refreshing, setRefreshing] = useState(false);

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;

  useEffect(() => {
    if (user) {
      fetchVideos(user.grade);
    }
  }, [user?.grade]);

  const onRefresh = async () => {
    setRefreshing(true);
    if (user) {
      await fetchVideos(user.grade);
    }
    setRefreshing(false);
  };

  const handleWatchVideos = () => {
    router.push('/feed');
  };

  const handleVideoPress = (videoId: string) => {
    router.push(`/video/${videoId}`);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.userName}>{user?.name || 'Friend'}!</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.coinsContainer}>
              <Ionicons name="star" size={20} color="#FFD700" />
              <Text style={styles.coinsText}>{user?.coins || 0}</Text>
            </View>
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => router.push('/settings')}
            >
              <Ionicons name="settings-outline" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="play-circle" size={24} color={theme.primary} />
            <Text style={styles.statValue}>{user?.statistics?.total_videos_watched || 0}</Text>
            <Text style={styles.statLabel}>Videos</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={styles.statValue}>{user?.statistics?.correct_answers || 0}</Text>
            <Text style={styles.statLabel}>Correct</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="flame" size={24} color="#F59E0B" />
            <Text style={styles.statValue}>{user?.statistics?.streak_days || 0}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="medal" size={24} color="#FFD700" />
            <Text style={styles.statValue}>{user?.medals?.length || 0}</Text>
            <Text style={styles.statLabel}>Medals</Text>
          </View>
        </View>
      </View>

      {/* Watch Videos Button - Full Screen Experience */}
      <TouchableOpacity 
        style={[styles.watchButton, { backgroundColor: theme.primary }]}
        onPress={handleWatchVideos}
        activeOpacity={0.8}
      >
        <View style={styles.watchButtonContent}>
          <View style={styles.watchButtonLeft}>
            <Ionicons name="play-circle" size={48} color="#FFF" />
            <View style={styles.watchButtonText}>
              <Text style={styles.watchButtonTitle}>Watch Videos</Text>
              <Text style={styles.watchButtonSubtitle}>
                Swipe through {videos.length} videos
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={28} color="#FFF" />
        </View>
        <View style={styles.watchButtonTags}>
          <View style={styles.featureTag}>
            <Ionicons name="swap-vertical" size={14} color={theme.primary} />
            <Text style={[styles.featureTagText, { color: theme.primary }]}>Swipe</Text>
          </View>
          <View style={styles.featureTag}>
            <Ionicons name="heart" size={14} color={theme.primary} />
            <Text style={[styles.featureTagText, { color: theme.primary }]}>Like</Text>
          </View>
          <View style={styles.featureTag}>
            <Ionicons name="share" size={14} color={theme.primary} />
            <Text style={[styles.featureTagText, { color: theme.primary }]}>Share</Text>
          </View>
          <View style={styles.featureTag}>
            <Ionicons name="school" size={14} color={theme.primary} />
            <Text style={[styles.featureTagText, { color: theme.primary }]}>Quiz</Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Video List */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Browse Videos</Text>
          <Text style={styles.sectionSubtitle}>
            Grade {user?.grade?.toUpperCase()}
          </Text>
        </View>

        {videos.length === 0 && !isLoading ? (
          <View style={styles.emptyState}>
            <Ionicons name="videocam-off" size={48} color="#CCC" />
            <Text style={styles.emptyText}>No videos available yet</Text>
            <Text style={styles.emptySubtext}>Pull down to refresh</Text>
          </View>
        ) : (
          videos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              theme={user?.theme as keyof typeof THEMES || 'ocean'}
              onPress={() => handleVideoPress(video.id)}
              medals={user?.medals || []}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  coinsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  coinsText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 16,
  },
  settingsButton: {
    padding: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  watchButton: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  watchButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  watchButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  watchButtonText: {
    gap: 4,
  },
  watchButtonTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
  },
  watchButtonSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  watchButtonTags: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 8,
  },
  featureTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  featureTagText: {
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
});
