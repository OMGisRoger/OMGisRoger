import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../src/stores/userStore';
import { useStoreStore } from '../../src/stores/storeStore';
import { THEMES } from '../../src/constants/themes';

const CATEGORY_ICONS: { [key: string]: any } = {
  theme: 'color-palette',
  avatar: 'person',
  subject_pack: 'book',
  language: 'globe',
};

export default function StoreScreen() {
  const { user, loadUser } = useUserStore();
  const { items, fetchItems, purchaseItem, isLoading } = useStoreStore();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;

  useEffect(() => {
    fetchItems();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchItems();
    setRefreshing(false);
  };

  const handlePurchase = async (item: any) => {
    if (!user) return;

    if (user.store_purchases?.includes(item.id)) {
      Alert.alert('Already Owned', 'You already have this item!');
      return;
    }

    if (user.coins < item.price) {
      Alert.alert(
        'Not Enough Coins',
        `You need ${item.price - user.coins} more coins to buy this item. Keep learning to earn more!`
      );
      return;
    }

    Alert.alert(
      'Confirm Purchase',
      `Buy ${item.name} for ${item.price} coins?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Buy',
          onPress: async () => {
            try {
              await purchaseItem(user.id, item.id);
              await loadUser();
              Alert.alert('Success!', `You now own ${item.name}!`);
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const categories = ['theme', 'avatar', 'subject_pack', 'language'];
  const filteredItems = selectedCategory
    ? items.filter((i) => i.category === selectedCategory)
    : items;

  const getItemIcon = (item: any): any => {
    const iconMap: { [key: string]: string } = {
      rocket: 'rocket',
      leaf: 'leaf',
      candy: 'heart',
      rainbow: 'star',
      lion: 'paw',
      elephant: 'paw',
      unicorn: 'sparkles',
      dragon: 'flame',
      music: 'musical-notes',
      palette: 'brush',
      code: 'code-slash',
      globe: 'globe',
    };
    return iconMap[item.icon] || 'gift';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Store</Text>
            <Text style={styles.headerSubtitle}>Unlock new items!</Text>
          </View>
          <View style={styles.coinsDisplay}>
            <Ionicons name="star" size={24} color="#FFD700" />
            <Text style={styles.coinsAmount}>{user?.coins || 0}</Text>
          </View>
        </View>
      </View>

      {/* Category Filters */}
      <View style={styles.categoriesContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[
              styles.categoryChip,
              !selectedCategory && { backgroundColor: theme.primary },
            ]}
            onPress={() => setSelectedCategory(null)}
          >
            <Ionicons
              name="apps"
              size={18}
              color={!selectedCategory ? '#FFF' : '#666'}
            />
            <Text
              style={[
                styles.categoryText,
                !selectedCategory && styles.selectedCategoryText,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                selectedCategory === cat && { backgroundColor: theme.primary },
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Ionicons
                name={CATEGORY_ICONS[cat]}
                size={18}
                color={selectedCategory === cat ? '#FFF' : '#666'}
              />
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === cat && styles.selectedCategoryText,
                ]}
              >
                {cat.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.itemsGrid}>
          {filteredItems.map((item) => {
            const isOwned = user?.store_purchases?.includes(item.id);
            const canAfford = (user?.coins || 0) >= item.price;

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.itemCard,
                  isOwned && styles.ownedCard,
                ]}
                onPress={() => handlePurchase(item)}
                disabled={isLoading}
              >
                <View
                  style={[
                    styles.itemIconContainer,
                    { backgroundColor: isOwned ? '#10B981' + '30' : theme.accent + '30' },
                  ]}
                >
                  <Ionicons
                    name={getItemIcon(item)}
                    size={36}
                    color={isOwned ? '#10B981' : theme.primary}
                  />
                </View>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemDescription} numberOfLines={2}>
                  {item.description}
                </Text>
                {isOwned ? (
                  <View style={[styles.ownedBadge, { backgroundColor: '#10B981' }]}>
                    <Ionicons name="checkmark" size={14} color="#FFF" />
                    <Text style={styles.ownedText}>Owned</Text>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.priceTag,
                      { backgroundColor: canAfford ? theme.primary : '#CCC' },
                    ]}
                  >
                    <Ionicons name="star" size={14} color="#FFD700" />
                    <Text style={styles.priceText}>{item.price}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* How to earn coins */}
        <View style={styles.earnSection}>
          <Text style={[styles.earnTitle, { color: theme.text }]}>How to Earn Coins</Text>
          <View style={styles.earnMethods}>
            <View style={styles.earnMethod}>
              <Ionicons name="play-circle" size={24} color={theme.primary} />
              <Text style={styles.earnText}>Watch Videos</Text>
            </View>
            <View style={styles.earnMethod}>
              <Ionicons name="checkmark-circle" size={24} color="#10B981" />
              <Text style={styles.earnText}>Answer Quiz Correctly</Text>
            </View>
            <View style={styles.earnMethod}>
              <Ionicons name="medal" size={24} color="#FFD700" />
              <Text style={styles.earnText}>Earn Medals</Text>
            </View>
            <View style={styles.earnMethod}>
              <Ionicons name="flame" size={24} color="#F59E0B" />
              <Text style={styles.earnText}>Keep a Streak</Text>
            </View>
          </View>
        </View>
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
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  coinsDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  coinsAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  categoriesContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFF',
    marginRight: 8,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  selectedCategoryText: {
    color: '#FFF',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  itemCard: {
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
  ownedCard: {
    borderWidth: 2,
    borderColor: '#10B981',
  },
  itemIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 16,
  },
  priceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  priceText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  ownedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  ownedText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  earnSection: {
    marginTop: 24,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
  },
  earnTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  earnMethods: {
    gap: 12,
  },
  earnMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  earnText: {
    fontSize: 14,
    color: '#666',
  },
});
