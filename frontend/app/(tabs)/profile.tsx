import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../src/stores/userStore';
import { THEMES, AVATARS } from '../../src/constants/themes';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loadUser, logout } = useUserStore();
  const [stats, setStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;
  const avatar = AVATARS[user?.avatar as keyof typeof AVATARS] || AVATARS.bear;

  useEffect(() => {
    if (user?.id) {
      loadStats();
    }
  }, [user?.id]);

  const loadStats = async () => {
    if (!user?.id) return;
    try {
      const response = await fetch(`${API_URL}/api/statistics/${user.id}`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUser();
    await loadStats();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/onboarding');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <View style={[styles.profileHeader, { backgroundColor: theme.primary }]}>
          <View style={[styles.avatarContainer, { backgroundColor: avatar.color }]}>
            <Ionicons name="paw" size={48} color="#FFF" />
          </View>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userGrade}>Grade {user?.grade?.toUpperCase()}</Text>
          <View style={styles.coinsRow}>
            <Ionicons name="star" size={20} color="#FFD700" />
            <Text style={styles.coinsText}>{user?.coins || 0} coins</Text>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsSection}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Your Progress</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Ionicons name="play-circle" size={28} color={theme.primary} />
              <Text style={styles.statValue}>{stats?.total_videos_watched || 0}</Text>
              <Text style={styles.statLabel}>Videos Watched</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="checkmark-circle" size={28} color="#10B981" />
              <Text style={styles.statValue}>{stats?.accuracy_percentage || 0}%</Text>
              <Text style={styles.statLabel}>Quiz Accuracy</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="time" size={28} color="#8B5CF6" />
              <Text style={styles.statValue}>{stats?.total_time_watched_minutes || 0}</Text>
              <Text style={styles.statLabel}>Minutes Learned</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="flame" size={28} color="#F59E0B" />
              <Text style={styles.statValue}>{stats?.streak_days || 0}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
          </View>
        </View>

        {/* Medals Summary */}
        <View style={styles.medalsSection}>
          <View style={styles.medalsHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Medals</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/medals')}>
              <Text style={[styles.viewAllText, { color: theme.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.medalsBreakdown}>
            <View style={styles.medalType}>
              <Ionicons name="medal" size={24} color="#CD7F32" />
              <Text style={styles.medalCount}>{stats?.medal_breakdown?.bronze || 0}</Text>
              <Text style={styles.medalLabel}>Bronze</Text>
            </View>
            <View style={styles.medalType}>
              <Ionicons name="medal" size={24} color="#C0C0C0" />
              <Text style={styles.medalCount}>{stats?.medal_breakdown?.silver || 0}</Text>
              <Text style={styles.medalLabel}>Silver</Text>
            </View>
            <View style={styles.medalType}>
              <Ionicons name="medal" size={24} color="#FFD700" />
              <Text style={styles.medalCount}>{stats?.medal_breakdown?.gold || 0}</Text>
              <Text style={styles.medalLabel}>Gold</Text>
            </View>
            <View style={styles.medalType}>
              <Ionicons name="medal" size={24} color="#E5E4E2" />
              <Text style={styles.medalCount}>{stats?.medal_breakdown?.platinum || 0}</Text>
              <Text style={styles.medalLabel}>Platinum</Text>
            </View>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/settings')}
          >
            <View style={[styles.menuIcon, { backgroundColor: theme.accent + '30' }]}>
              <Ionicons name="settings" size={22} color={theme.primary} />
            </View>
            <Text style={styles.menuText}>Settings</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/(tabs)/store')}
          >
            <View style={[styles.menuIcon, { backgroundColor: '#F59E0B' + '30' }]}>
              <Ionicons name="cart" size={22} color="#F59E0B" />
            </View>
            <Text style={styles.menuText}>Store</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.menuItem, styles.logoutItem]} onPress={handleLogout}>
            <View style={[styles.menuIcon, { backgroundColor: '#EF4444' + '30' }]}>
              <Ionicons name="log-out" size={22} color="#EF4444" />
            </View>
            <Text style={[styles.menuText, { color: '#EF4444' }]}>Log Out</Text>
            <Ionicons name="chevron-forward" size={20} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 20,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  userGrade: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 12,
  },
  coinsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  coinsText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 16,
  },
  statsSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statItem: {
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
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  medalsSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  medalsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  medalsBreakdown: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  medalType: {
    alignItems: 'center',
  },
  medalCount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  medalLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  menuSection: {
    paddingHorizontal: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  logoutItem: {
    marginTop: 8,
  },
});
