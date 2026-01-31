import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../src/stores/userStore';
import { useVideoStore } from '../../src/stores/videoStore';
import { THEMES } from '../../src/constants/themes';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface Subject {
  id: string;
  name: string;
}

export default function SubjectsScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();
  const { fetchVideos, videos } = useVideoStore();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(user?.selected_subjects || []);

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;

  useEffect(() => {
    loadSubjects();
  }, [user?.grade]);

  useEffect(() => {
    setSelectedSubjects(user?.selected_subjects || []);
  }, [user?.selected_subjects]);

  const loadSubjects = async () => {
    if (!user?.grade) return;
    try {
      const response = await fetch(`${API_URL}/api/subjects/${user.grade}`);
      if (response.ok) {
        const data = await response.json();
        setSubjects(data);
      }
    } catch (error) {
      console.error('Error loading subjects:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSubjects();
    setRefreshing(false);
  };

  const toggleSubject = async (subjectId: string) => {
    const newSelected = selectedSubjects.includes(subjectId)
      ? selectedSubjects.filter((s) => s !== subjectId)
      : [...selectedSubjects, subjectId];
    
    setSelectedSubjects(newSelected);
    await updateUser({ selected_subjects: newSelected });
  };

  const handleSubjectPress = (subjectId: string) => {
    fetchVideos(user?.grade, subjectId);
    router.push('/(tabs)/home');
  };

  const getSubjectIcon = (subjectId: string): any => {
    const iconMap: { [key: string]: string } = {
      colors: 'color-palette',
      numbers: 'calculator',
      shapes: 'shapes',
      animals: 'paw',
      abc: 'text',
      reading: 'book',
      math: 'calculator',
      science: 'flask',
      history: 'time',
      geography: 'globe',
      art: 'brush',
      music: 'musical-notes',
      biology: 'leaf',
      chemistry: 'beaker',
      physics: 'planet',
      algebra: 'stats-chart',
    };

    for (const key of Object.keys(iconMap)) {
      if (subjectId.toLowerCase().includes(key)) {
        return iconMap[key];
      }
    }
    return 'school';
  };

  const getVideoCount = (subjectId: string) => {
    return videos.filter((v) => v.subject === subjectId).length;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <Text style={styles.headerTitle}>My Subjects</Text>
        <Text style={styles.headerSubtitle}>Grade {user?.grade?.toUpperCase()}</Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Available Subjects</Text>
        <Text style={styles.sectionSubtitle}>Tap to view videos, long press to add/remove from favorites</Text>

        <View style={styles.subjectsGrid}>
          {subjects.map((subject) => {
            const isSelected = selectedSubjects.includes(subject.id);
            return (
              <TouchableOpacity
                key={subject.id}
                style={[
                  styles.subjectCard,
                  isSelected && { borderColor: theme.primary, borderWidth: 2 },
                ]}
                onPress={() => handleSubjectPress(subject.id)}
                onLongPress={() => toggleSubject(subject.id)}
              >
                <View style={[styles.subjectIconContainer, { backgroundColor: theme.accent + '30' }]}>
                  <Ionicons name={getSubjectIcon(subject.id)} size={32} color={theme.primary} />
                </View>
                <Text style={styles.subjectName}>{subject.name}</Text>
                {isSelected && (
                  <View style={[styles.selectedBadge, { backgroundColor: theme.primary }]}>
                    <Ionicons name="star" size={12} color="#FFF" />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {selectedSubjects.length > 0 && (
          <View style={styles.favoritesSection}>
            <Text style={[styles.favoritesTitle, { color: theme.text }]}>Your Favorites</Text>
            <View style={styles.favoritesList}>
              {subjects
                .filter((s) => selectedSubjects.includes(s.id))
                .map((subject) => (
                  <TouchableOpacity
                    key={subject.id}
                    style={[styles.favoriteChip, { backgroundColor: theme.primary }]}
                    onPress={() => handleSubjectPress(subject.id)}
                  >
                    <Ionicons name={getSubjectIcon(subject.id)} size={16} color="#FFF" />
                    <Text style={styles.favoriteChipText}>{subject.name}</Text>
                  </TouchableOpacity>
                ))}
            </View>
          </View>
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
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  subjectsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  subjectCard: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    position: 'relative',
  },
  subjectIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  subjectName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoritesSection: {
    marginTop: 24,
  },
  favoritesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  favoritesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  favoriteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
  },
  favoriteChipText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
});
