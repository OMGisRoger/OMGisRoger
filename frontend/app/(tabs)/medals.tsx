import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../src/stores/userStore';
import { THEMES, MEDAL_COLORS } from '../../src/constants/themes';
import { MedalBadge } from '../../src/components/MedalBadge';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function MedalsScreen() {
  const { user } = useUserStore();
  const [allMedals, setAllMedals] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;

  useEffect(() => {
    loadMedals();
  }, [user?.id]);

  const loadMedals = async () => {
    if (!user?.id) return;
    try {
      const response = await fetch(`${API_URL}/api/medals/${user.id}`);
      if (response.ok) {
        const data = await response.json();
        setAllMedals(data);
      }
    } catch (error) {
      console.error('Error loading medals:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMedals();
    setRefreshing(false);
  };

  const earnedMedals = allMedals.filter((m) => m.earned);
  const lockedMedals = allMedals.filter((m) => !m.earned);

  const getMedalsByTier = (tier: string) => {
    return allMedals.filter((m) => m.tier === tier);
  };

  const earnedByTier = {
    bronze: earnedMedals.filter((m) => m.tier === 'bronze').length,
    silver: earnedMedals.filter((m) => m.tier === 'silver').length,
    gold: earnedMedals.filter((m) => m.tier === 'gold').length,
    platinum: earnedMedals.filter((m) => m.tier === 'platinum').length,
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <Text style={styles.headerTitle}>My Medals</Text>
        <Text style={styles.headerSubtitle}>
          {earnedMedals.length} of {allMedals.length} earned
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Overview */}
        <View style={styles.statsOverview}>
          {(['bronze', 'silver', 'gold', 'platinum'] as const).map((tier) => (
            <View
              key={tier}
              style={[styles.tierStat, { borderColor: MEDAL_COLORS[tier] }]}
            >
              <Ionicons name="medal" size={24} color={MEDAL_COLORS[tier]} />
              <Text style={styles.tierCount}>
                {earnedByTier[tier]}/{getMedalsByTier(tier).length}
              </Text>
              <Text style={[styles.tierLabel, { color: MEDAL_COLORS[tier] }]}>
                {tier.charAt(0).toUpperCase() + tier.slice(1)}
              </Text>
            </View>
          ))}
        </View>

        {/* Recently Earned */}
        {earnedMedals.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Recently Earned</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.medalsRow}>
                {earnedMedals.slice(0, 5).map((medal) => (
                  <View key={medal.id} style={styles.medalItem}>
                    <MedalBadge medal={medal} size="large" showDetails />
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* All Medals by Tier */}
        {(['bronze', 'silver', 'gold', 'platinum'] as const).map((tier) => {
          const tierMedals = getMedalsByTier(tier);
          if (tierMedals.length === 0) return null;

          return (
            <View key={tier} style={styles.section}>
              <View style={styles.tierHeader}>
                <Ionicons name="medal" size={20} color={MEDAL_COLORS[tier]} />
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {tier.charAt(0).toUpperCase() + tier.slice(1)} Medals
                </Text>
              </View>
              <View style={styles.medalsGrid}>
                {tierMedals.map((medal) => (
                  <View key={medal.id} style={styles.medalGridItem}>
                    <MedalBadge medal={medal} size="medium" showDetails />
                    {!medal.earned && (
                      <Text style={styles.requirementText}>
                        {medal.requirement_type.replace(/_/g, ' ')}: {medal.requirement_value}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            </View>
          );
        })}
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
  statsOverview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  tierStat: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 2,
  },
  tierCount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  tierLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  section: {
    marginBottom: 24,
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  medalsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  medalItem: {
    alignItems: 'center',
    width: 100,
  },
  medalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  medalGridItem: {
    width: '30%',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  requirementText: {
    fontSize: 10,
    color: '#999',
    marginTop: 4,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
});
