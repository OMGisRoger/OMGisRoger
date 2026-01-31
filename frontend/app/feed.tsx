import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Share,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore } from '../src/stores/userStore';
import { useVideoStore } from '../src/stores/videoStore';
import { useQuizStore } from '../src/stores/quizStore';
import { THEMES } from '../src/constants/themes';
import { QuizModal } from '../src/components/QuizModal';

const { width, height } = Dimensions.get('window');

export default function FeedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, loadUser } = useUserStore();
  const { videos, fetchVideos } = useVideoStore();
  const { generateQuiz, submitQuiz, currentQuiz, quizResult, isLoading: quizLoading, clearQuiz } = useQuizStore();
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [watchCounts, setWatchCounts] = useState<{[key: string]: number}>({});
  const [watchedForQuiz, setWatchedForQuiz] = useState<string[]>([]);
  const [likedVideos, setLikedVideos] = useState<string[]>([]);
  const [dislikedVideos, setDislikedVideos] = useState<string[]>([]);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizCounter, setQuizCounter] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isVideoLoading, setIsVideoLoading] = useState(true);
  
  const videoRef = useRef<Video>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;

  useEffect(() => {
    if (user) {
      fetchVideos(user.grade);
    }
  }, [user?.grade]);

  const getQuizThreshold = useCallback(() => {
    if (!user || videos.length === 0) return 5;
    
    const currentVideo = videos[currentIndex];
    if (!currentVideo) return 5;
    
    const settings = user.video_settings || { short_video_limit: 5, long_video_limit: 3 };
    const isShortVideo = currentVideo.duration <= 30;
    
    return isShortVideo ? settings.short_video_limit : settings.long_video_limit;
  }, [user, videos, currentIndex]);

  const handleVideoEnd = useCallback(() => {
    if (videos.length === 0) return;
    const currentVideo = videos[currentIndex];
    if (!currentVideo) return;
    
    const videoId = currentVideo.id;
    
    setWatchCounts(prev => {
      const newCount = (prev[videoId] || 0) + 1;
      const updatedCounts = { ...prev, [videoId]: newCount };
      
      // Only count towards quiz if watched <= 2 times, or +1 for every additional 2 watches
      if (newCount <= 2) {
        if (!watchedForQuiz.includes(videoId)) {
          setWatchedForQuiz(current => [...current, videoId]);
          setQuizCounter(c => c + 1);
        }
      } else if (newCount % 2 === 0) {
        // Every 2 additional watches after the first 2, add +1
        setQuizCounter(c => c + 1);
      }
      
      return updatedCounts;
    });
  }, [currentIndex, videos, watchedForQuiz]);

  useEffect(() => {
    const threshold = getQuizThreshold();
    if (quizCounter >= threshold && watchedForQuiz.length > 0) {
      // Time to show quiz
      triggerQuiz();
    }
  }, [quizCounter, getQuizThreshold, watchedForQuiz]);

  const triggerQuiz = async () => {
    if (!user || watchedForQuiz.length === 0) return;
    setShowQuiz(true);
    await generateQuiz(user.id, watchedForQuiz);
  };

  const handleQuizSubmit = async (answers: number[]) => {
    if (!currentQuiz || !user) return;
    await submitQuiz(user.id, currentQuiz.id, answers);
    await loadUser();
  };

  const handleQuizClose = () => {
    setShowQuiz(false);
    clearQuiz();
    setWatchedForQuiz([]);
    setQuizCounter(0);
    setWatchCounts({});
  };

  const handleLike = () => {
    if (!currentVideo) return;
    const videoId = currentVideo.id;
    if (likedVideos.includes(videoId)) {
      setLikedVideos(prev => prev.filter(id => id !== videoId));
    } else {
      setLikedVideos(prev => [...prev, videoId]);
      setDislikedVideos(prev => prev.filter(id => id !== videoId));
    }
  };

  const handleDislike = () => {
    if (!currentVideo) return;
    const videoId = currentVideo.id;
    if (dislikedVideos.includes(videoId)) {
      setDislikedVideos(prev => prev.filter(id => id !== videoId));
    } else {
      setDislikedVideos(prev => [...prev, videoId]);
      setLikedVideos(prev => prev.filter(id => id !== videoId));
    }
  };

  const handleShare = async () => {
    if (!currentVideo) return;
    try {
      await Share.share({
        message: `Check out this educational video: ${currentVideo.title}`,
        title: currentVideo.title,
      });
    } catch (error) {
      console.log('Error sharing:', error);
    }
  };

  const handleReport = () => {
    if (!currentVideo) return;
    Alert.alert(
      'Report Video',
      'Why are you reporting this video?',
      [
        { text: 'Inappropriate Content', onPress: () => Alert.alert('Reported', 'Thank you for your feedback!') },
        { text: 'Not Educational', onPress: () => Alert.alert('Reported', 'Thank you for your feedback!') },
        { text: 'Technical Issue', onPress: () => Alert.alert('Reported', 'We will look into this!') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const newIndex = Math.round(offsetY / height);
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < videos.length) {
      setCurrentIndex(newIndex);
      setIsVideoLoading(true);
    }
  };

  const togglePlayPause = async () => {
    if (isPlaying) {
      await videoRef.current?.pauseAsync();
    } else {
      await videoRef.current?.playAsync();
    }
  };

  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      setIsPlaying(status.isPlaying);
      setIsVideoLoading(false);
      if (status.didJustFinish) {
        handleVideoEnd();
        videoRef.current?.replayAsync();
      }
    }
  };

  if (videos.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={styles.loadingText}>Loading videos...</Text>
      </View>
    );
  }

  const currentVideo = videos[currentIndex];
  const isLiked = currentVideo && likedVideos.includes(currentVideo.id);
  const isDisliked = currentVideo && dislikedVideos.includes(currentVideo.id);
  const threshold = getQuizThreshold();

  return (
    <View style={styles.container}>
      {/* Video ScrollView */}
      <ScrollView
        ref={scrollViewRef}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        decelerationRate="fast"
        snapToInterval={height}
        snapToAlignment="start"
      >
        {videos.map((video, index) => (
          <View key={video.id} style={styles.videoPage}>
            {/* Background Image */}
            <Image 
              source={{ uri: video.thumbnail }} 
              style={styles.backgroundImage}
            />
            
            {/* Video (only render current) */}
            {index === currentIndex && (
              <TouchableOpacity 
                style={styles.videoTouchable} 
                activeOpacity={1}
                onPress={togglePlayPause}
              >
                <Video
                  ref={videoRef}
                  source={{ uri: video.video_url }}
                  style={styles.video}
                  resizeMode={ResizeMode.COVER}
                  isLooping={true}
                  shouldPlay={true}
                  onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
                />
              </TouchableOpacity>
            )}

            {/* Loading indicator */}
            {index === currentIndex && isVideoLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#FFF" />
              </View>
            )}

            {/* Play/Pause indicator */}
            {index === currentIndex && !isPlaying && !isVideoLoading && (
              <View style={styles.pauseOverlay}>
                <Ionicons name="play" size={80} color="rgba(255,255,255,0.8)" />
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Header Overlay */}
      <View style={[styles.headerOverlay, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={28} color="#FFF" />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>EduKids</Text>
          <Text style={styles.gradeText}>Grade {user?.grade?.toUpperCase()}</Text>
        </View>

        <View style={styles.headerRight}>
          <View style={styles.coinsContainer}>
            <Ionicons name="star" size={18} color="#FFD700" />
            <Text style={styles.coinsText}>{user?.coins || 0}</Text>
          </View>
        </View>
      </View>

      {/* Video Info Overlay - Bottom Left */}
      <View style={[styles.videoInfoOverlay, { bottom: insets.bottom + 100 }]}>
        <Text style={styles.videoTitle}>{currentVideo?.title}</Text>
        <Text style={styles.videoDescription} numberOfLines={2}>
          {currentVideo?.description}
        </Text>
        <View style={styles.tagsRow}>
          <View style={[styles.subjectTag, { backgroundColor: theme.primary }]}>
            <Text style={styles.subjectTagText}>
              {currentVideo?.subject?.replace(/_/g, ' ')}
            </Text>
          </View>
          {currentVideo?.tags?.slice(0, 2).map((tag: string, index: number) => (
            <Text key={index} style={styles.hashTag}>#{tag}</Text>
          ))}
        </View>
      </View>

      {/* Action Buttons Overlay - Right Side */}
      <View style={[styles.actionsOverlay, { bottom: insets.bottom + 120 }]}>
        {/* Like */}
        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
          <Ionicons 
            name={isLiked ? "heart" : "heart-outline"} 
            size={32} 
            color={isLiked ? "#EF4444" : "#FFF"} 
          />
          <Text style={styles.actionText}>Like</Text>
        </TouchableOpacity>

        {/* Dislike */}
        <TouchableOpacity style={styles.actionButton} onPress={handleDislike}>
          <Ionicons 
            name={isDisliked ? "thumbs-down" : "thumbs-down-outline"} 
            size={30} 
            color={isDisliked ? "#F59E0B" : "#FFF"} 
          />
          <Text style={styles.actionText}>Dislike</Text>
        </TouchableOpacity>

        {/* Share */}
        <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
          <Ionicons name="paper-plane-outline" size={30} color="#FFF" />
          <Text style={styles.actionText}>Share</Text>
        </TouchableOpacity>

        {/* Report */}
        <TouchableOpacity style={styles.actionButton} onPress={handleReport}>
          <Ionicons name="flag-outline" size={28} color="#FFF" />
          <Text style={styles.actionText}>Report</Text>
        </TouchableOpacity>
      </View>

      {/* Duration Badge */}
      <View style={styles.durationBadge}>
        <Text style={styles.durationText}>
          {currentVideo && `${Math.floor(currentVideo.duration / 60)}:${(currentVideo.duration % 60).toString().padStart(2, '0')}`}
        </Text>
      </View>

      {/* Quiz Progress */}
      <View style={[styles.quizProgress, { bottom: insets.bottom + 20 }]}>
        <View style={styles.quizProgressInner}>
          <Ionicons name="school" size={18} color={theme.primary} />
          <View style={styles.progressBarContainer}>
            <View 
              style={[
                styles.progressBar, 
                { 
                  width: `${Math.min((quizCounter / threshold) * 100, 100)}%`,
                  backgroundColor: theme.primary 
                }
              ]} 
            />
          </View>
          <Text style={styles.quizProgressText}>
            {quizCounter}/{threshold}
          </Text>
        </View>
      </View>

      {/* Swipe Hint */}
      {currentIndex === 0 && (
        <View style={styles.swipeHint}>
          <Ionicons name="chevron-up" size={24} color="rgba(255,255,255,0.7)" />
          <Text style={styles.swipeHintText}>Swipe up for more</Text>
        </View>
      )}

      {/* Quiz Modal */}
      <QuizModal
        visible={showQuiz}
        quiz={currentQuiz}
        result={quizResult}
        theme={user?.theme as keyof typeof THEMES || 'ocean'}
        isLoading={quizLoading}
        onSubmit={handleQuizSubmit}
        onClose={handleQuizClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFF',
    marginTop: 16,
    fontSize: 16,
  },
  videoPage: {
    width: width,
    height: height,
    backgroundColor: '#000',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  videoTouchable: {
    ...StyleSheet.absoluteFillObject,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  gradeText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  coinsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    gap: 4,
  },
  coinsText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  videoInfoOverlay: {
    position: 'absolute',
    left: 16,
    right: 80,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 12,
    borderRadius: 12,
  },
  videoTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  videoDescription: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  subjectTag: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  subjectTagText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  hashTag: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
  },
  actionsOverlay: {
    position: 'absolute',
    right: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 12,
    borderRadius: 24,
    gap: 16,
  },
  actionButton: {
    alignItems: 'center',
    padding: 4,
  },
  actionText: {
    color: '#FFF',
    fontSize: 11,
    marginTop: 2,
  },
  durationBadge: {
    position: 'absolute',
    top: 100,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  durationText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  quizProgress: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  quizProgressInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  progressBarContainer: {
    flex: 1,
    height: 6,
    backgroundColor: '#E5E5E5',
    borderRadius: 3,
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  quizProgressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  swipeHint: {
    position: 'absolute',
    bottom: 200,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  swipeHintText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
  },
});
