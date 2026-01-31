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
  Platform,
  FlatList,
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

interface VideoItemProps {
  video: any;
  isActive: boolean;
  theme: any;
  onLike: () => void;
  onDislike: () => void;
  onShare: () => void;
  onReport: () => void;
  onVideoEnd: () => void;
  likedVideos: string[];
  dislikedVideos: string[];
}

const VideoItem: React.FC<VideoItemProps> = ({
  video,
  isActive,
  theme,
  onLike,
  onDislike,
  onShare,
  onReport,
  onVideoEnd,
  likedVideos,
  dislikedVideos,
}) => {
  const videoRef = useRef<Video>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isActive) {
      videoRef.current?.playAsync();
    } else {
      videoRef.current?.pauseAsync();
      videoRef.current?.setPositionAsync(0);
    }
  }, [isActive]);

  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      setIsPlaying(status.isPlaying);
      setIsLoading(false);
      if (status.didJustFinish) {
        onVideoEnd();
        // Loop the video
        videoRef.current?.replayAsync();
      }
    }
  };

  const togglePlayPause = async () => {
    if (isPlaying) {
      await videoRef.current?.pauseAsync();
    } else {
      await videoRef.current?.playAsync();
    }
  };

  const isLiked = likedVideos.includes(video.id);
  const isDisliked = dislikedVideos.includes(video.id);

  return (
    <View style={styles.videoContainer}>
      {/* Background Image Fallback */}
      <View style={styles.thumbnailBackground}>
        <Image 
          source={{ uri: video.thumbnail }} 
          style={styles.thumbnailImage}
        />
      </View>
      
      <TouchableOpacity 
        style={styles.videoTouchable} 
        activeOpacity={1}
        onPress={togglePlayPause}
      >
        {/* Video with poster image */}
        <Video
          ref={videoRef}
          source={{ uri: video.video_url }}
          posterSource={{ uri: video.thumbnail }}
          usePoster={true}
          posterStyle={styles.posterImage}
          style={styles.video}
          resizeMode={ResizeMode.COVER}
          isLooping={true}
          shouldPlay={isActive}
          onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
        />
        
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#FFF" />
          </View>
        )}

        {!isPlaying && !isLoading && (
          <View style={styles.pauseOverlay}>
            <Ionicons name="play" size={80} color="rgba(255,255,255,0.8)" />
          </View>
        )}
      </TouchableOpacity>

      {/* Video Info - Bottom Left (Always visible) */}
      <View style={styles.videoInfo} pointerEvents="none">
        <Text style={styles.videoTitle}>{video.title}</Text>
        <Text style={styles.videoDescription} numberOfLines={2}>
          {video.description}
        </Text>
        <View style={styles.tagsRow}>
          <View style={[styles.subjectTag, { backgroundColor: theme.primary }]}>
            <Text style={styles.subjectTagText}>
              {video.subject?.replace(/_/g, ' ')}
            </Text>
          </View>
          {video.tags?.slice(0, 2).map((tag: string, index: number) => (
            <Text key={index} style={styles.hashTag}>#{tag}</Text>
          ))}
        </View>
      </View>

      {/* Action Buttons - Right Side (Instagram Style - Always visible) */}
      <View style={styles.actionsContainer}>
        {/* Like Button */}
        <TouchableOpacity style={styles.actionButton} onPress={onLike}>
          <Ionicons 
            name={isLiked ? "heart" : "heart-outline"} 
            size={32} 
            color={isLiked ? "#EF4444" : "#FFF"} 
          />
          <Text style={styles.actionText}>Like</Text>
        </TouchableOpacity>

        {/* Dislike Button */}
        <TouchableOpacity style={styles.actionButton} onPress={onDislike}>
          <Ionicons 
            name={isDisliked ? "thumbs-down" : "thumbs-down-outline"} 
            size={30} 
            color={isDisliked ? "#F59E0B" : "#FFF"} 
          />
          <Text style={styles.actionText}>Dislike</Text>
        </TouchableOpacity>

        {/* Share Button */}
        <TouchableOpacity style={styles.actionButton} onPress={onShare}>
          <Ionicons name="paper-plane-outline" size={30} color="#FFF" />
          <Text style={styles.actionText}>Share</Text>
        </TouchableOpacity>

        {/* Report Button */}
        <TouchableOpacity style={styles.actionButton} onPress={onReport}>
          <Ionicons name="flag-outline" size={28} color="#FFF" />
          <Text style={styles.actionText}>Report</Text>
        </TouchableOpacity>
      </View>

      {/* Duration Badge */}
      <View style={styles.durationBadge}>
        <Text style={styles.durationText}>
          {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
        </Text>
      </View>
    </View>
  );
};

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
  
  const flatListRef = useRef<FlatList>(null);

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

  const handleVideoEnd = useCallback((videoId: string) => {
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
  }, [watchedForQuiz]);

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

  const handleLike = (videoId: string) => {
    if (likedVideos.includes(videoId)) {
      setLikedVideos(prev => prev.filter(id => id !== videoId));
    } else {
      setLikedVideos(prev => [...prev, videoId]);
      setDislikedVideos(prev => prev.filter(id => id !== videoId));
    }
    // Note: This is a social action, does NOT count towards quiz
  };

  const handleDislike = (videoId: string) => {
    if (dislikedVideos.includes(videoId)) {
      setDislikedVideos(prev => prev.filter(id => id !== videoId));
    } else {
      setDislikedVideos(prev => [...prev, videoId]);
      setLikedVideos(prev => prev.filter(id => id !== videoId));
    }
    // Note: This is a social action, does NOT count towards quiz
  };

  const handleShare = async (video: any) => {
    try {
      await Share.share({
        message: `Check out this educational video: ${video.title}`,
        title: video.title,
      });
    } catch (error) {
      console.log('Error sharing:', error);
    }
    // Note: This is a social action, does NOT count towards quiz
  };

  const handleReport = (video: any) => {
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
    // Note: This is a social action, does NOT count towards quiz
  };

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index || 0);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const renderItem = useCallback(({ item, index }: { item: any; index: number }) => (
    <VideoItem
      video={item}
      isActive={index === currentIndex}
      theme={theme}
      onLike={() => handleLike(item.id)}
      onDislike={() => handleDislike(item.id)}
      onShare={() => handleShare(item)}
      onReport={() => handleReport(item)}
      onVideoEnd={() => handleVideoEnd(item.id)}
      likedVideos={likedVideos}
      dislikedVideos={dislikedVideos}
    />
  ), [currentIndex, theme, likedVideos, dislikedVideos, handleVideoEnd]);

  if (videos.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={styles.loadingText}>Loading videos...</Text>
      </View>
    );
  }

  const threshold = getQuizThreshold();

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={videos}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={height}
        snapToAlignment="start"
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: height,
          offset: height * index,
          index,
        })}
      />

      {/* Top Header Overlay */}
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

      {/* Quiz Progress Indicator */}
      <View style={[styles.quizProgress, { bottom: insets.bottom + 80 }]}>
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
  videoContainer: {
    width: width,
    height: height,
    backgroundColor: '#000',
  },
  thumbnailBackground: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  videoTouchable: {
    flex: 1,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  posterImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoInfo: {
    position: 'absolute',
    bottom: 100,
    left: 16,
    right: 80,
    zIndex: 10,
  },
  videoTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  videoDescription: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginBottom: 12,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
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
  actionsContainer: {
    position: 'absolute',
    right: 12,
    bottom: 120,
    alignItems: 'center',
    gap: 20,
    zIndex: 10,
  },
  actionButton: {
    alignItems: 'center',
    padding: 4,
  },
  actionText: {
    color: '#FFF',
    fontSize: 11,
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  durationBadge: {
    position: 'absolute',
    top: 100,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 10,
  },
  durationText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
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
