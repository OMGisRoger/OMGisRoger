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
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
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
  const { videos, fetchFeed, trackEngagement } = useVideoStore();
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
  
  const videoRefs = useRef<{[key: number]: Video | null}>({});
  const scrollViewRef = useRef<ScrollView>(null);
  const uiTimeout = useRef<NodeJS.Timeout | null>(null);
  const uiOpacity = useRef(new Animated.Value(0)).current;

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;
  const screenHeight = height;

  useEffect(() => {
    if (user) {
      fetchFeed(user.id);
    }
  }, [user?.id]);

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

  const handleVideoEnd = useCallback(async (videoId: string) => {
    const currentVideo = videos.find(v => v.id === videoId);
    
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

    // Track video completion engagement
    if (user && currentVideo) {
      await trackEngagement(user.id, {
        video_id: videoId,
        category: currentVideo.category || currentVideo.subject || 'general',
        watch_time: currentVideo.duration || 30,
        completed: true,
        liked: likedVideos.includes(videoId),
        replayed: (watchCounts[videoId] || 0) > 0,
      });
    }
  }, [watchedForQuiz, user, videos, likedVideos, watchCounts, trackEngagement]);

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

  const handleLike = async () => {
    const currentVideo = videos[currentIndex];
    if (!currentVideo || !user) return;
    const videoId = currentVideo.id;
    if (likedVideos.includes(videoId)) {
      setLikedVideos(prev => prev.filter(id => id !== videoId));
    } else {
      setLikedVideos(prev => [...prev, videoId]);
      setDislikedVideos(prev => prev.filter(id => id !== videoId));
      // Track like engagement
      await trackEngagement(user.id, {
        video_id: videoId,
        category: currentVideo.category || currentVideo.subject || 'general',
        watch_time: 0,
        completed: false,
        liked: true,
        replayed: false,
      });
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

  const handleScroll = async (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const newIndex = Math.round(offsetY / screenHeight);
    
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < videos.length) {
      // Pause previous video
      const prevVideoRef = videoRefs.current[currentIndex];
      if (prevVideoRef) {
        await prevVideoRef.pauseAsync();
        await prevVideoRef.setPositionAsync(0);
      }
      
      setCurrentIndex(newIndex);
      
      // Play new video
      setTimeout(async () => {
        const newVideoRef = videoRefs.current[newIndex];
        if (newVideoRef) {
          await newVideoRef.playAsync();
        }
      }, 100);
    }
  };

  const handlePlaybackStatusUpdate = (videoId: string, index: number) => (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      if (status.didJustFinish && index === currentIndex) {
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
      {/* Video ScrollView with Paging */}
      <ScrollView
        ref={scrollViewRef}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={screenHeight}
        snapToAlignment="start"
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
      >
        {videos.map((video, index) => (
          <TouchableWithoutFeedback key={video.id} onPress={toggleUI}>
            <View style={[styles.videoPage, { height: screenHeight }]}>
              {/* Background Image */}
              <Image 
                source={{ uri: video.thumbnail }} 
                style={styles.backgroundImage}
                blurRadius={3}
              />
              
              {/* Video - only render for current and adjacent */}
              {Math.abs(index - currentIndex) <= 1 && (
                <Video
                  ref={(ref) => { videoRefs.current[index] = ref; }}
                  source={{ uri: video.video_url }}
                  style={styles.video}
                  resizeMode={ResizeMode.CONTAIN}
                  isLooping={true}
                  shouldPlay={index === currentIndex}
                  onPlaybackStatusUpdate={handlePlaybackStatusUpdate(video.id, index)}
                />
              )}
            </View>
          </TouchableWithoutFeedback>
        ))}
      </ScrollView>

      {/* Action Buttons - Always visible on right side */}
      <View style={[styles.actionsContainer, { bottom: screenHeight / 2 - 100 }]}>
        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
          <View style={styles.actionIconBg}>
            <Ionicons 
              name={isLiked ? "heart" : "heart-outline"} 
              size={28} 
              color={isLiked ? "#EF4444" : "#FFF"} 
            />
          </View>
          <Text style={styles.actionText}>Like</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleDislike}>
          <View style={styles.actionIconBg}>
            <Ionicons 
              name={isDisliked ? "thumbs-down" : "thumbs-down-outline"} 
              size={26} 
              color={isDisliked ? "#F59E0B" : "#FFF"} 
            />
          </View>
          <Text style={styles.actionText}>Dislike</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
          <View style={styles.actionIconBg}>
            <Ionicons name="paper-plane-outline" size={26} color="#FFF" />
          </View>
          <Text style={styles.actionText}>Share</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleReport}>
          <View style={styles.actionIconBg}>
            <Ionicons name="flag-outline" size={24} color="#FFF" />
          </View>
          <Text style={styles.actionText}>Report</Text>
        </TouchableOpacity>
      </View>

      {/* Video Info - Bottom */}
      <View style={[styles.videoInfo, { bottom: insets.bottom + 30 }]}>
        <Text style={styles.videoTitle}>{currentVideo?.title}</Text>
        <Text style={styles.videoDescription} numberOfLines={2}>
          {currentVideo?.description}
        </Text>
        <View style={styles.tagsRow}>
          <View style={[styles.subjectTag, { backgroundColor: theme.primary }]}>
            <Text style={styles.subjectTagText}>
              {(currentVideo?.category || currentVideo?.subject)?.replace(/_/g, ' ')}
            </Text>
          </View>
          {currentVideo?.tags?.slice(0, 2).map((tag: string, idx: number) => (
            <Text key={idx} style={styles.hashTag}>#{tag}</Text>
          ))}
        </View>
      </View>

      {/* Menu Button - Always visible */}
      <TouchableOpacity 
        style={[styles.menuButton, { top: insets.top + 16 }]} 
        onPress={() => setShowMenu(true)}
      >
        <Ionicons name="menu" size={28} color="#FFF" />
      </TouchableOpacity>

      {/* UI Overlay (shows on tap) */}
      {showUI && (
        <Animated.View style={[styles.uiOverlay, { opacity: uiOpacity }]} pointerEvents="box-none">
          {/* Header */}
          <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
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
          <View style={[styles.quizProgress, { bottom: insets.bottom + 120 }]}>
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
                  <View style={styles.userTextInfo}>
                    <Text style={styles.userName}>{user?.name}</Text>
                    <Text style={styles.userGrade}>Grade {user?.grade?.toUpperCase()}</Text>
                  </View>
                  <View style={styles.coinsDisplay}>
                    <Ionicons name="star" size={20} color="#FFD700" />
                    <Text style={styles.coinsAmount}>{user?.coins || 0}</Text>
                  </View>
                </View>

                <ScrollView style={styles.menuItems} showsVerticalScrollIndicator={false}>
                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/home')}>
                    <View style={[styles.menuIconBg, { backgroundColor: theme.primary + '20' }]}>
                      <Ionicons name="home" size={22} color={theme.primary} />
                    </View>
                    <Text style={styles.menuItemText}>Home</Text>
                    <Ionicons name="chevron-forward" size={20} color="#CCC" />
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/subjects')}>
                    <View style={[styles.menuIconBg, { backgroundColor: '#10B981' + '20' }]}>
                      <Ionicons name="book" size={22} color="#10B981" />
                    </View>
                    <Text style={styles.menuItemText}>Subjects</Text>
                    <Ionicons name="chevron-forward" size={20} color="#CCC" />
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/medals')}>
                    <View style={[styles.menuIconBg, { backgroundColor: '#FFD700' + '20' }]}>
                      <Ionicons name="medal" size={22} color="#FFD700" />
                    </View>
                    <Text style={styles.menuItemText}>Medals</Text>
                    <Ionicons name="chevron-forward" size={20} color="#CCC" />
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/store')}>
                    <View style={[styles.menuIconBg, { backgroundColor: '#8B5CF6' + '20' }]}>
                      <Ionicons name="cart" size={22} color="#8B5CF6" />
                    </View>
                    <Text style={styles.menuItemText}>Store</Text>
                    <Ionicons name="chevron-forward" size={20} color="#CCC" />
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/(tabs)/profile')}>
                    <View style={[styles.menuIconBg, { backgroundColor: '#EC4899' + '20' }]}>
                      <Ionicons name="person" size={22} color="#EC4899" />
                    </View>
                    <Text style={styles.menuItemText}>Profile</Text>
                    <Ionicons name="chevron-forward" size={20} color="#CCC" />
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo('/settings')}>
                    <View style={[styles.menuIconBg, { backgroundColor: '#6B7280' + '20' }]}>
                      <Ionicons name="settings" size={22} color="#6B7280" />
                    </View>
                    <Text style={styles.menuItemText}>Settings</Text>
                    <Ionicons name="chevron-forward" size={20} color="#CCC" />
                  </TouchableOpacity>
                </ScrollView>

                {/* Quiz Progress in Menu */}
                <View style={[styles.menuQuizProgress, { backgroundColor: theme.primary + '15' }]}>
                  <View style={styles.menuQuizHeader}>
                    <Ionicons name="school" size={20} color={theme.primary} />
                    <Text style={[styles.menuQuizTitle, { color: theme.primary }]}>Quiz Progress</Text>
                  </View>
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
                    <Text style={styles.menuQuizText}>
                      {quizCounter}/{threshold}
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
  videoPage: {
    width: width,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  video: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  actionsContainer: {
    position: 'absolute',
    right: 8,
    alignItems: 'center',
    gap: 16,
  },
  actionButton: {
    alignItems: 'center',
  },
  actionIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    color: '#FFF',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  videoInfo: {
    position: 'absolute',
    left: 16,
    right: 70,
  },
  videoTitle: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 6,
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  videoDescription: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 14,
    marginBottom: 10,
    textShadowColor: 'rgba(0,0,0,0.9)',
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
    paddingVertical: 5,
    borderRadius: 14,
  },
  subjectTagText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  hashTag: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 13,
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  menuButton: {
    position: 'absolute',
    left: 16,
    backgroundColor: 'rgba(0,0,0,0.4)',
    padding: 10,
    borderRadius: 24,
  },
  uiOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 60,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerCenter: {
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  gradeText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  coinsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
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
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  durationText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  menuContainer: {
    backgroundColor: '#FFF',
    width: '85%',
    height: '100%',
    paddingHorizontal: 20,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  menuTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#333',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userTextInfo: {
    marginLeft: 12,
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  userGrade: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  coinsDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  coinsAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  menuItems: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 14,
  },
  menuIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  menuQuizProgress: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 30,
  },
  menuQuizHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  menuQuizTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  menuProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuProgressBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 4,
  },
  menuProgressBar: {
    height: '100%',
    borderRadius: 4,
  },
  menuQuizText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
});
