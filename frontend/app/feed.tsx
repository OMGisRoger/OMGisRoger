import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ActivityIndicator,
  Alert,
  Share,
  Image,
  Animated,
  Modal,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PagerView from 'react-native-pager-view';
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
  const [showUI, setShowUI] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  
  const videoRefs = useRef<{[key: number]: Video | null}>({});
  const pagerRef = useRef<PagerView>(null);
  const uiTimeout = useRef<NodeJS.Timeout | null>(null);
  const uiOpacity = useRef(new Animated.Value(0)).current;

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;

  useEffect(() => {
    if (user) {
      fetchVideos(user.grade);
    }
  }, [user?.grade]);

  // Auto-hide UI after 3 seconds
  useEffect(() => {
    if (showUI) {
      Animated.timing(uiOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
      
      if (uiTimeout.current) clearTimeout(uiTimeout.current);
      uiTimeout.current = setTimeout(() => {
        hideUI();
      }, 3000);
    }
    
    return () => {
      if (uiTimeout.current) clearTimeout(uiTimeout.current);
    };
  }, [showUI]);

  const hideUI = () => {
    Animated.timing(uiOpacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setShowUI(false));
  };

  const toggleUI = () => {
    if (showUI) {
      hideUI();
    } else {
      setShowUI(true);
    }
  };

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
        setQuizCounter(c => c + 1);
      }
      
      return updatedCounts;
    });
  }, [watchedForQuiz]);

  useEffect(() => {
    const threshold = getQuizThreshold();
    if (quizCounter >= threshold && watchedForQuiz.length > 0 && !showQuiz) {
      triggerQuiz();
    }
  }, [quizCounter]);

  const triggerQuiz = async () => {
    if (!user || watchedForQuiz.length === 0) return;
    // Pause current video
    const currentVideoRef = videoRefs.current[currentIndex];
    if (currentVideoRef) {
      await currentVideoRef.pauseAsync();
    }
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
    // Resume video
    const currentVideoRef = videoRefs.current[currentIndex];
    if (currentVideoRef) {
      currentVideoRef.playAsync();
    }
  };

  const handleLike = () => {
    const currentVideo = videos[currentIndex];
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
    const currentVideo = videos[currentIndex];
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
    const currentVideo = videos[currentIndex];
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
    const currentVideo = videos[currentIndex];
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

  const onPageSelected = async (e: any) => {
    const newIndex = e.nativeEvent.position;
    
    // Pause previous video
    const prevVideoRef = videoRefs.current[currentIndex];
    if (prevVideoRef) {
      await prevVideoRef.pauseAsync();
      await prevVideoRef.setPositionAsync(0);
    }
    
    setCurrentIndex(newIndex);
    setIsPlaying(true);
    
    // Play new video
    const newVideoRef = videoRefs.current[newIndex];
    if (newVideoRef) {
      await newVideoRef.playAsync();
    }
  };

  const handlePlaybackStatusUpdate = (videoId: string) => (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      if (status.didJustFinish) {
        handleVideoEnd(videoId);
      }
    }
  };

  const navigateTo = (route: string) => {
    setShowMenu(false);
    router.push(route as any);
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
      {/* Video Pager */}
      <PagerView
        ref={pagerRef}
        style={styles.pagerView}
        initialPage={0}
        orientation="vertical"
        onPageSelected={onPageSelected}
      >
        {videos.map((video, index) => (
          <View key={video.id} style={styles.page}>
            {/* Background Image */}
            <Image 
              source={{ uri: video.thumbnail }} 
              style={styles.backgroundImage}
              blurRadius={2}
            />
            
            {/* Video */}
            <TouchableWithoutFeedback onPress={toggleUI}>
              <View style={styles.videoWrapper}>
                <Video
                  ref={(ref) => { videoRefs.current[index] = ref; }}
                  source={{ uri: video.video_url }}
                  style={styles.video}
                  resizeMode={ResizeMode.CONTAIN}
                  isLooping={true}
                  shouldPlay={index === currentIndex}
                  onPlaybackStatusUpdate={handlePlaybackStatusUpdate(video.id)}
                />
              </View>
            </TouchableWithoutFeedback>
          </View>
        ))}
      </PagerView>

      {/* Action Buttons - Always visible on right side */}
      <View style={[styles.actionsContainer, { bottom: height / 2 - 120 }]}>
        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
          <Ionicons 
            name={isLiked ? "heart" : "heart-outline"} 
            size={34} 
            color={isLiked ? "#EF4444" : "#FFF"} 
          />
          <Text style={styles.actionText}>Like</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleDislike}>
          <Ionicons 
            name={isDisliked ? "thumbs-down" : "thumbs-down-outline"} 
            size={32} 
            color={isDisliked ? "#F59E0B" : "#FFF"} 
          />
          <Text style={styles.actionText}>Dislike</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
          <Ionicons name="paper-plane-outline" size={32} color="#FFF" />
          <Text style={styles.actionText}>Share</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleReport}>
          <Ionicons name="flag-outline" size={30} color="#FFF" />
          <Text style={styles.actionText}>Report</Text>
        </TouchableOpacity>
      </View>

      {/* Video Info - Bottom */}
      <View style={[styles.videoInfo, { bottom: insets.bottom + 20 }]}>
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
          {currentVideo?.tags?.slice(0, 2).map((tag: string, idx: number) => (
            <Text key={idx} style={styles.hashTag}>#{tag}</Text>
          ))}
        </View>
      </View>

      {/* UI Overlay (shows on tap) */}
      {showUI && (
        <Animated.View style={[styles.uiOverlay, { opacity: uiOpacity }]}>
          {/* Header */}
          <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
            <TouchableOpacity style={styles.menuButton} onPress={() => setShowMenu(true)}>
              <Ionicons name="menu" size={30} color="#FFF" />
            </TouchableOpacity>
            
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>EduKids</Text>
              <Text style={styles.gradeText}>Grade {user?.grade?.toUpperCase()}</Text>
            </View>

            <View style={styles.coinsContainer}>
              <Ionicons name="star" size={18} color="#FFD700" />
              <Text style={styles.coinsText}>{user?.coins || 0}</Text>
            </View>
          </View>

          {/* Quiz Progress */}
          <View style={[styles.quizProgress, { bottom: insets.bottom + 100 }]}>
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

          {/* Duration */}
          <View style={[styles.durationBadge, { top: insets.top + 70 }]}>
            <Text style={styles.durationText}>
              {currentVideo && `${Math.floor(currentVideo.duration / 60)}:${(currentVideo.duration % 60).toString().padStart(2, '0')}`}
            </Text>
          </View>
        </Animated.View>
      )}

      {/* Menu Button (always visible) */}
      <TouchableOpacity 
        style={[styles.floatingMenuButton, { top: insets.top + 10 }]} 
        onPress={() => setShowMenu(true)}
      >
        <Ionicons name="menu" size={28} color="#FFF" />
      </TouchableOpacity>

      {/* Menu Modal */}
      <Modal
        visible={showMenu}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMenu(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowMenu(false)}>
          <View style={styles.menuOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.menuContainer, { paddingTop: insets.top + 20 }]}>
                <View style={styles.menuHeader}>
                  <Text style={styles.menuTitle}>Menu</Text>
                  <TouchableOpacity onPress={() => setShowMenu(false)}>
                    <Ionicons name="close" size={28} color="#333" />
                  </TouchableOpacity>
                </View>

                <View style={styles.userInfo}>
                  <View style={[styles.avatarCircle, { backgroundColor: theme.primary }]}>
                    <Ionicons name="paw" size={32} color="#FFF" />
                  </View>
                  <View>
                    <Text style={styles.userName}>{user?.name}</Text>
                    <Text style={styles.userGrade}>Grade {user?.grade?.toUpperCase()}</Text>
                  </View>
                  <View style={styles.coinsDisplay}>
                    <Ionicons name="star" size={20} color="#FFD700" />
                    <Text style={styles.coinsAmount}>{user?.coins || 0}</Text>
                  </View>
                </View>

                <ScrollView style={styles.menuItems}>
                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/home')}>
                    <Ionicons name="home" size={24} color={theme.primary} />
                    <Text style={styles.menuItemText}>Home</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/subjects')}>
                    <Ionicons name="book" size={24} color={theme.primary} />
                    <Text style={styles.menuItemText}>Subjects</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/medals')}>
                    <Ionicons name="medal" size={24} color={theme.primary} />
                    <Text style={styles.menuItemText}>Medals</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/store')}>
                    <Ionicons name="cart" size={24} color={theme.primary} />
                    <Text style={styles.menuItemText}>Store</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/profile')}>
                    <Ionicons name="person" size={24} color={theme.primary} />
                    <Text style={styles.menuItemText}>Profile</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/settings')}>
                    <Ionicons name="settings" size={24} color={theme.primary} />
                    <Text style={styles.menuItemText}>Settings</Text>
                  </TouchableOpacity>
                </ScrollView>

                {/* Quiz Progress in Menu */}
                <View style={[styles.menuQuizProgress, { backgroundColor: theme.primary + '20' }]}>
                  <Text style={styles.menuQuizTitle}>Quiz Progress</Text>
                  <View style={styles.menuProgressRow}>
                    <View style={styles.menuProgressBarContainer}>
                      <View 
                        style={[
                          styles.menuProgressBar, 
                          { 
                            width: `${Math.min((quizCounter / threshold) * 100, 100)}%`,
                            backgroundColor: theme.primary 
                          }
                        ]} 
                      />
                    </View>
                    <Text style={[styles.menuQuizText, { color: theme.primary }]}>
                      {quizCounter}/{threshold} videos
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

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
  pagerView: {
    flex: 1,
  },
  page: {
    flex: 1,
    backgroundColor: '#000',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  videoWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  actionsContainer: {
    position: 'absolute',
    right: 12,
    alignItems: 'center',
    gap: 20,
  },
  actionButton: {
    alignItems: 'center',
    padding: 8,
  },
  actionText: {
    color: '#FFF',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  videoInfo: {
    position: 'absolute',
    left: 16,
    right: 80,
  },
  videoTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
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
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  uiOverlay: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'box-none',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  menuButton: {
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
  coinsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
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
  durationBadge: {
    position: 'absolute',
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  durationText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  floatingMenuButton: {
    position: 'absolute',
    left: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10,
    borderRadius: 25,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  menuContainer: {
    backgroundColor: '#FFF',
    width: '80%',
    height: '100%',
    paddingHorizontal: 20,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  menuTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    marginBottom: 16,
    gap: 12,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  userGrade: {
    fontSize: 14,
    color: '#666',
  },
  coinsDisplay: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  coinsAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  menuItems: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  menuItemText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  menuQuizProgress: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  menuQuizTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  menuProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuProgressBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E5E5',
    borderRadius: 4,
  },
  menuProgressBar: {
    height: '100%',
    borderRadius: 4,
  },
  menuQuizText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
