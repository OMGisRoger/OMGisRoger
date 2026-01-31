import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '../src/stores/userStore';
import { THEMES, AVATARS } from '../src/constants/themes';

const { width } = Dimensions.get('window');

const GRADES = [
  { id: 'pre-k', name: 'Pre-K', age: '3-4' },
  { id: 'k', name: 'Kindergarten', age: '5-6' },
  { id: '1', name: 'Grade 1', age: '6-7' },
  { id: '2', name: 'Grade 2', age: '7-8' },
  { id: '3', name: 'Grade 3', age: '8-9' },
  { id: '4', name: 'Grade 4', age: '9-10' },
  { id: '5', name: 'Grade 5', age: '10-11' },
  { id: '6', name: 'Grade 6', age: '11-12' },
  { id: '7', name: 'Grade 7', age: '12-13' },
  { id: '8', name: 'Grade 8', age: '13-14' },
  { id: '9', name: 'Grade 9', age: '14-15' },
  { id: '10', name: 'Grade 10', age: '15-16' },
  { id: '11', name: 'Grade 11', age: '16-17' },
  { id: '12', name: 'Grade 12', age: '17-18' },
];

export default function Onboarding() {
  const router = useRouter();
  const { createUser, isLoading } = useUserStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [grade, setGrade] = useState('');
  const [avatar, setAvatar] = useState('bear');
  const [theme, setTheme] = useState('ocean');

  const currentTheme = THEMES[theme as keyof typeof THEMES] || THEMES.ocean;

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    await createUser({
      name,
      age: parseInt(age) || 5,
      grade,
      avatar,
      theme,
    });
    router.replace('/(tabs)/home');
  };

  const canProceed = () => {
    switch (step) {
      case 0:
        return name.trim().length >= 2;
      case 1:
        return age.trim().length > 0 && grade;
      case 2:
        return true;
      case 3:
        return true;
      default:
        return false;
    }
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <View style={styles.stepContent}>
            <View style={styles.iconCircle}>
              <Ionicons name="person" size={48} color={currentTheme.primary} />
            </View>
            <Text style={[styles.stepTitle, { color: currentTheme.text }]}>What's your name?</Text>
            <TextInput
              style={[styles.input, { borderColor: currentTheme.primary }]}
              placeholder="Enter your name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              placeholderTextColor="#999"
            />
          </View>
        );
      case 1:
        return (
          <View style={styles.stepContent}>
            <View style={styles.iconCircle}>
              <Ionicons name="school" size={48} color={currentTheme.primary} />
            </View>
            <Text style={[styles.stepTitle, { color: currentTheme.text }]}>Tell us about yourself</Text>
            <TextInput
              style={[styles.input, { borderColor: currentTheme.primary }]}
              placeholder="How old are you?"
              value={age}
              onChangeText={setAge}
              keyboardType="number-pad"
              placeholderTextColor="#999"
            />
            <Text style={styles.labelText}>Select your grade:</Text>
            <ScrollView style={styles.gradeScrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.gradesGrid}>
                {GRADES.map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    style={[
                      styles.gradeItem,
                      grade === g.id && { backgroundColor: currentTheme.primary },
                    ]}
                    onPress={() => setGrade(g.id)}
                  >
                    <Text
                      style={[
                        styles.gradeText,
                        grade === g.id && styles.selectedGradeText,
                      ]}
                    >
                      {g.name}
                    </Text>
                    <Text
                      style={[
                        styles.gradeAge,
                        grade === g.id && styles.selectedGradeAge,
                      ]}
                    >
                      ({g.age})
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        );
      case 2:
        return (
          <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: currentTheme.text }]}>Choose your buddy!</Text>
            <View style={styles.avatarsGrid}>
              {Object.values(AVATARS).slice(0, 6).map((av) => (
                <TouchableOpacity
                  key={av.id}
                  style={[
                    styles.avatarItem,
                    avatar === av.id && {
                      borderColor: currentTheme.primary,
                      borderWidth: 3,
                      backgroundColor: currentTheme.accent + '30',
                    },
                  ]}
                  onPress={() => setAvatar(av.id)}
                >
                  <Ionicons name="paw" size={40} color={av.color} />
                  <Text style={styles.avatarName}>{av.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 3:
        return (
          <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: currentTheme.text }]}>Pick your favorite theme!</Text>
            <View style={styles.themesGrid}>
              {Object.values(THEMES).map((th) => (
                <TouchableOpacity
                  key={th.id}
                  style={[
                    styles.themeItem,
                    { backgroundColor: th.primary },
                    theme === th.id && styles.selectedTheme,
                  ]}
                  onPress={() => setTheme(th.id)}
                >
                  <Ionicons name={th.icon as any} size={32} color="#FFF" />
                  <Text style={styles.themeName}>{th.name}</Text>
                  {theme === th.id && (
                    <View style={styles.checkMark}>
                      <Ionicons name="checkmark" size={16} color="#FFF" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.background }]}>
      <KeyboardAvoidingView 
        style={styles.keyboardView} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <View style={styles.progressContainer}>
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                style={[
                  styles.progressDot,
                  i <= step ? { backgroundColor: currentTheme.primary } : {},
                ]}
              />
            ))}
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent}
          contentContainerStyle={styles.scrollContentContainer}
          keyboardShouldPersistTaps="handled"
        >
          {renderStep()}
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 && (
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
              <Ionicons name="arrow-back" size={24} color={currentTheme.primary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.nextButton,
              { backgroundColor: currentTheme.primary },
              !canProceed() && styles.disabledButton,
            ]}
            onPress={handleNext}
            disabled={!canProceed() || isLoading}
          >
            <Text style={styles.nextButtonText}>
              {step === 3 ? "Let's Go!" : 'Next'}
            </Text>
            <Ionicons name={step === 3 ? 'rocket' : 'arrow-forward'} size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E5E5E5',
  },
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  stepContent: {
    flex: 1,
    paddingTop: 40,
    alignItems: 'center',
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    padding: 16,
    borderWidth: 2,
    borderRadius: 12,
    fontSize: 18,
    backgroundColor: '#FFF',
    marginBottom: 16,
  },
  labelText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  gradeScrollView: {
    width: '100%',
    maxHeight: 250,
  },
  gradesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  gradeItem: {
    width: (width - 56) / 3,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFF',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  gradeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  selectedGradeText: {
    color: '#FFF',
  },
  gradeAge: {
    fontSize: 11,
    color: '#666',
  },
  selectedGradeAge: {
    color: 'rgba(255,255,255,0.8)',
  },
  avatarsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  avatarItem: {
    width: (width - 72) / 3,
    aspectRatio: 1,
    borderRadius: 16,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarName: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  themesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  themeItem: {
    width: (width - 72) / 3,
    aspectRatio: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  selectedTheme: {
    transform: [{ scale: 1.05 }],
    borderWidth: 3,
    borderColor: '#FFF',
  },
  themeName: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  checkMark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: 20,
    gap: 12,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  disabledButton: {
    opacity: 0.5,
  },
  nextButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
  },
});
