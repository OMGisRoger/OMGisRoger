import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../src/stores/userStore';
import { THEMES, AVATARS } from '../src/constants/themes';

const GRADES = [
  { id: 'pre-k', name: 'Pre-K' },
  { id: 'k', name: 'Kindergarten' },
  { id: '1', name: 'Grade 1' },
  { id: '2', name: 'Grade 2' },
  { id: '3', name: 'Grade 3' },
  { id: '4', name: 'Grade 4' },
  { id: '5', name: 'Grade 5' },
  { id: '6', name: 'Grade 6' },
  { id: '7', name: 'Grade 7' },
  { id: '8', name: 'Grade 8' },
  { id: '9', name: 'Grade 9' },
  { id: '10', name: 'Grade 10' },
  { id: '11', name: 'Grade 11' },
  { id: '12', name: 'Grade 12' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();
  
  const [selectedTheme, setSelectedTheme] = useState(user?.theme || 'ocean');
  const [selectedAvatar, setSelectedAvatar] = useState(user?.avatar || 'bear');
  const [selectedGrade, setSelectedGrade] = useState(user?.grade || 'k');
  const [shortVideoLimit, setShortVideoLimit] = useState(user?.video_settings?.short_video_limit || 5);
  const [longVideoLimit, setLongVideoLimit] = useState(user?.video_settings?.long_video_limit || 3);
  const [hasChanges, setHasChanges] = useState(false);

  const currentTheme = THEMES[selectedTheme as keyof typeof THEMES] || THEMES.ocean;

  useEffect(() => {
    if (user) {
      setSelectedTheme(user.theme);
      setSelectedAvatar(user.avatar);
      setSelectedGrade(user.grade);
      setShortVideoLimit(user.video_settings?.short_video_limit || 5);
      setLongVideoLimit(user.video_settings?.long_video_limit || 3);
    }
  }, [user]);

  useEffect(() => {
    const changed =
      selectedTheme !== user?.theme ||
      selectedAvatar !== user?.avatar ||
      selectedGrade !== user?.grade ||
      shortVideoLimit !== (user?.video_settings?.short_video_limit || 5) ||
      longVideoLimit !== (user?.video_settings?.long_video_limit || 3);
    setHasChanges(changed);
  }, [selectedTheme, selectedAvatar, selectedGrade, shortVideoLimit, longVideoLimit, user]);

  const handleSave = async () => {
    await updateUser({
      theme: selectedTheme,
      avatar: selectedAvatar,
      grade: selectedGrade,
      video_settings: {
        short_video_limit: shortVideoLimit,
        long_video_limit: longVideoLimit,
      },
    });
    Alert.alert('Saved!', 'Your settings have been updated.');
    setHasChanges(false);
  };

  const ownedThemes = ['ocean', ...(user?.store_purchases?.filter((p) => 
    THEMES[p as keyof typeof THEMES]
  ) || [])];

  const ownedAvatars = ['bear', 'cat', 'dog', 'rabbit', ...(user?.store_purchases?.filter((p) =>
    AVATARS[p as keyof typeof AVATARS]
  ) || [])];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.background }]}>
      <View style={[styles.header, { backgroundColor: currentTheme.primary }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        {hasChanges && (
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Theme Selection */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>Theme</Text>
          <View style={styles.themesGrid}>
            {Object.values(THEMES).map((th) => {
              const isOwned = ownedThemes.includes(th.id) || th.id === 'ocean';
              return (
                <TouchableOpacity
                  key={th.id}
                  style={[
                    styles.themeItem,
                    { backgroundColor: th.primary },
                    selectedTheme === th.id && styles.selectedItem,
                    !isOwned && styles.lockedItem,
                  ]}
                  onPress={() => isOwned && setSelectedTheme(th.id)}
                  disabled={!isOwned}
                >
                  <Ionicons name={th.icon as any} size={24} color="#FFF" />
                  <Text style={styles.itemName}>{th.name}</Text>
                  {selectedTheme === th.id && (
                    <View style={styles.checkMark}>
                      <Ionicons name="checkmark" size={14} color="#FFF" />
                    </View>
                  )}
                  {!isOwned && (
                    <View style={styles.lockBadge}>
                      <Ionicons name="lock-closed" size={12} color="#FFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Avatar Selection */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>Avatar</Text>
          <View style={styles.avatarsGrid}>
            {Object.values(AVATARS).map((av) => {
              const isOwned = ownedAvatars.includes(av.id);
              return (
                <TouchableOpacity
                  key={av.id}
                  style={[
                    styles.avatarItem,
                    selectedAvatar === av.id && { borderColor: currentTheme.primary, borderWidth: 3 },
                    !isOwned && styles.lockedItem,
                  ]}
                  onPress={() => isOwned && setSelectedAvatar(av.id)}
                  disabled={!isOwned}
                >
                  <Ionicons name="paw" size={32} color={av.color} />
                  <Text style={styles.avatarName}>{av.name}</Text>
                  {!isOwned && (
                    <View style={styles.lockBadge}>
                      <Ionicons name="lock-closed" size={12} color="#FFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Grade Selection */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>Grade Level</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.gradesRow}>
              {GRADES.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  style={[
                    styles.gradeChip,
                    selectedGrade === g.id && { backgroundColor: currentTheme.primary },
                  ]}
                  onPress={() => setSelectedGrade(g.id)}
                >
                  <Text
                    style={[
                      styles.gradeChipText,
                      selectedGrade === g.id && styles.selectedChipText,
                    ]}
                  >
                    {g.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Video Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>Quiz Settings</Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Ionicons name="timer-outline" size={24} color={currentTheme.primary} />
              <View style={styles.settingText}>
                <Text style={styles.settingLabel}>Short Videos (≤30s)</Text>
                <Text style={styles.settingDesc}>Quiz after {shortVideoLimit} videos</Text>
              </View>
            </View>
            <View style={styles.counterControls}>
              <TouchableOpacity
                style={[styles.counterBtn, { backgroundColor: currentTheme.primary }]}
                onPress={() => setShortVideoLimit(Math.max(1, shortVideoLimit - 1))}
              >
                <Ionicons name="remove" size={20} color="#FFF" />
              </TouchableOpacity>
              <Text style={styles.counterValue}>{shortVideoLimit}</Text>
              <TouchableOpacity
                style={[styles.counterBtn, { backgroundColor: currentTheme.primary }]}
                onPress={() => setShortVideoLimit(Math.min(20, shortVideoLimit + 1))}
              >
                <Ionicons name="add" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Ionicons name="videocam-outline" size={24} color={currentTheme.primary} />
              <View style={styles.settingText}>
                <Text style={styles.settingLabel}>Long Videos ({'>'}30s)</Text>
                <Text style={styles.settingDesc}>Quiz after {longVideoLimit} videos</Text>
              </View>
            </View>
            <View style={styles.counterControls}>
              <TouchableOpacity
                style={[styles.counterBtn, { backgroundColor: currentTheme.primary }]}
                onPress={() => setLongVideoLimit(Math.max(1, longVideoLimit - 1))}
              >
                <Ionicons name="remove" size={20} color="#FFF" />
              </TouchableOpacity>
              <Text style={styles.counterValue}>{longVideoLimit}</Text>
              <TouchableOpacity
                style={[styles.counterBtn, { backgroundColor: currentTheme.primary }]}
                onPress={() => setLongVideoLimit(Math.min(5, longVideoLimit + 1))}
              >
                <Ionicons name="add" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginLeft: 8,
  },
  saveButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  saveButtonText: {
    color: '#FFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  themesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  themeItem: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  selectedItem: {
    borderWidth: 3,
    borderColor: '#FFF',
  },
  lockedItem: {
    opacity: 0.5,
  },
  itemName: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  checkMark: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  avatarItem: {
    width: '23%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  avatarName: {
    fontSize: 10,
    color: '#666',
    marginTop: 4,
  },
  gradesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  gradeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FFF',
  },
  gradeChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  selectedChipText: {
    color: '#FFF',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  settingText: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  settingDesc: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  counterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    minWidth: 24,
    textAlign: 'center',
  },
});
