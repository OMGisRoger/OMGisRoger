import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import { useUserStore } from '../../src/stores/userStore';
import { useVideoStore } from '../../src/stores/videoStore';
import { useQuizStore } from '../../src/stores/quizStore';
import { THEMES, MEDAL_COLORS } from '../../src/constants/themes';
import { QuizModal } from '../../src/components/QuizModal';

const { width, height } = Dimensions.get('window');

export default function VideoPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, addWatchedVideo, watchedVideos, clearWatchedVideos, loadUser } = useUserStore();
  const { getVideo, recordWatch } = useVideoStore();
  const { generateQuiz, submitQuiz, currentQuiz, quizResult, isLoading, clearQuiz } = useQuizStore();
  
  const [video, setVideo] = useState<any>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [videoCompleted, setVideoCompleted] = useState(false);
  const videoRef = useRef<Video>(null);

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;

  useEffect(() => {
    loadVideoData();
  }, [id]);

  const loadVideoData = async () => {
    if (!id) return;
    const videoData = await getVideo(id);
    if (videoData) {
      setVideo(videoData);
    } else {
      Alert.alert('Error', 'Video not found');
      router.back();
    }
  };

  const handleVideoEnd = async () => {
    if (!video || !user || videoCompleted) return;
    setVideoCompleted(true);

    // Record the watch
    const result = await recordWatch(video.id, user.id);
    addWatchedVideo(video.id);

    // Show any new medals
    if (result?.new_medals?.length > 0) {
      Alert.alert(
        'New Medal!',
        `You earned: ${result.new_medals.map((m: any) => m.name).join(', ')}`,
        [{ text: 'Awesome!' }]
      );
    }

    // Check if quiz should be shown
    const settings = user.video_settings || { short_video_limit: 5, long_video_limit: 3 };
    const isShortVideo = video.duration <= 30;
    const limit = isShortVideo ? settings.short_video_limit : settings.long_video_limit;
    
    // Calculate mixed limit based on watched videos
    const currentWatched = watchedVideos.length + 1; // +1 for current video
    
    if (currentWatched >= limit) {
      // Generate and show quiz
      setShowQuiz(true);
      await generateQuiz(user.id, [...watchedVideos, video.id]);
    }
  };

  const handleQuizSubmit = async (answers: number[]) => {
    if (!currentQuiz || !user) return;
    await submitQuiz(user.id, currentQuiz.id, answers);
    await loadUser(); // Refresh user data
  };

  const handleQuizClose = () => {
    setShowQuiz(false);
    clearQuiz();
    clearWatchedVideos();
    router.back();
  };

  if (!video) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </SafeAreaView>
    );
  }

  const earnedMedals = user?.medals || [];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <View style={styles.watchedCounter}>
          <Ionicons name="play-circle" size={18} color={theme.primary} />
          <Text style={[styles.watchedText, { color: theme.primary }]}>
            {watchedVideos.length} watched
          </Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Video Player with Medal Frame */}
        <View style={styles.videoContainer}>
          {/* Medal Frame */}
          {earnedMedals.length > 0 && (
            <View style={styles.medalFrame}>
              {earnedMedals.slice(0, 4).map((medal, index) => (
                <View
                  key={medal.id}
                  style={[
                    styles.frameMedal,
                    {
                      backgroundColor: MEDAL_COLORS[medal.tier as keyof typeof MEDAL_COLORS],
                      left: index === 0 || index === 2 ? -10 : undefined,
                      right: index === 1 || index === 3 ? -10 : undefined,
                      top: index < 2 ? -10 : undefined,
                      bottom: index >= 2 ? -10 : undefined,
                    },
                  ]}
                >
                  <Ionicons name="medal" size={16} color="#FFF" />
                </View>
              ))}
            </View>
          )}

          <Video
            ref={videoRef}
            source={{ uri: video.video_url }}
            style={styles.video}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
            isLooping={false}
            onPlaybackStatusUpdate={(status: any) => {
              if (status.isLoaded) {
                setIsPlaying(status.isPlaying);
                if (status.didJustFinish && !videoCompleted) {
                  handleVideoEnd();
                }
              }
            }}
          />
        </View>

        {/* Video Info */}
        <View style={styles.videoInfo}>
          <Text style={[styles.videoTitle, { color: theme.text }]}>{video.title}</Text>
          <View style={styles.metaRow}>
            <View style={[styles.subjectBadge, { backgroundColor: theme.accent + '30' }]}>
              <Text style={[styles.subjectText, { color: theme.primary }]}>
                {video.subject?.replace(/_/g, ' ')}
              </Text>
            </View>
            <View style={styles.durationInfo}>
              <Ionicons name="time" size={16} color="#666" />
              <Text style={styles.durationText}>
                {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
              </Text>
            </View>
            <View style={styles.viewsInfo}>
              <Ionicons name="eye" size={16} color="#666" />
              <Text style={styles.viewsText}>{video.view_count} views</Text>
            </View>
          </View>
          <Text style={styles.description}>{video.description}</Text>
        </View>

        {/* Progress to Quiz */}
        <View style={[styles.progressCard, { backgroundColor: theme.primary + '15' }]}>
          <View style={styles.progressHeader}>
            <Ionicons name="school" size={24} color={theme.primary} />
            <Text style={[styles.progressTitle, { color: theme.text }]}>Quiz Progress</Text>
          </View>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                { 
                  width: `${(watchedVideos.length / (user?.video_settings?.short_video_limit || 5)) * 100}%`,
                  backgroundColor: theme.primary 
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            Watch {Math.max(0, (user?.video_settings?.short_video_limit || 5) - watchedVideos.length)} more videos for a knowledge quiz!
          </Text>
        </View>

        {/* Tags */}
        {video.tags?.length > 0 && (
          <View style={styles.tagsSection}>
            <Text style={[styles.tagsTitle, { color: theme.text }]}>Tags</Text>
            <View style={styles.tagsRow}>
              {video.tags.map((tag: string, index: number) => (
                <View key={index} style={[styles.tag, { backgroundColor: theme.accent + '30' }]}>
                  <Text style={[styles.tagText, { color: theme.primary }]}>#{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Quiz Modal */}
      <QuizModal
        visible={showQuiz}
        quiz={currentQuiz}
        result={quizResult}
        theme={user?.theme as keyof typeof THEMES || 'ocean'}
        isLoading={isLoading}
        onSubmit={handleQuizSubmit}
        onClose={handleQuizClose}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    padding: 8,
  },
  watchedCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  watchedText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  videoContainer: {
    position: 'relative',
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  medalFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    pointerEvents: 'none',
  },
  frameMedal: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  video: {
    width: '100%',
    height: 220,
  },
  videoInfo: {
    padding: 16,
  },
  videoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  subjectBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  subjectText: {
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  durationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  durationText: {
    fontSize: 14,
    color: '#666',
  },
  viewsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewsText: {
    fontSize: 14,
    color: '#666',
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  progressCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 4,
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
  },
  tagsSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  tagsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagText: {
    fontSize: 14,
  },
});
