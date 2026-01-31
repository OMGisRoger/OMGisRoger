import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEMES } from '../constants/themes';
import { MedalBadge } from './MedalBadge';

const { width, height } = Dimensions.get('window');

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation: string;
  difficulty: string;
}

interface QuizModalProps {
  visible: boolean;
  quiz: {
    id: string;
    questions: QuizQuestion[];
  } | null;
  result: {
    score: number;
    total_questions: number;
    earned_coins: number;
    earned_medals: any[];
    questions: QuizQuestion[];
    user_answers: number[];
    percentage: number;
  } | null;
  theme: keyof typeof THEMES;
  isLoading: boolean;
  onSubmit: (answers: number[]) => void;
  onClose: () => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  visible,
  quiz,
  result,
  theme,
  isLoading,
  onSubmit,
  onClose,
}) => {
  const currentTheme = THEMES[theme] || THEMES.ocean;
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);

  const handleAnswer = (answerIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = answerIndex;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (quiz && currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else if (quiz) {
      onSubmit(answers);
    }
  };

  const handleClose = () => {
    setCurrentQuestion(0);
    setAnswers([]);
    onClose();
  };

  const renderQuiz = () => {
    if (!quiz || quiz.questions.length === 0) return null;
    const question = quiz.questions[currentQuestion];

    return (
      <View style={styles.quizContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${((currentQuestion + 1) / quiz.questions.length) * 100}%`,
                backgroundColor: currentTheme.primary,
              },
            ]}
          />
        </View>
        <Text style={styles.questionCount}>
          Question {currentQuestion + 1} of {quiz.questions.length}
        </Text>
        <Text style={[styles.question, { color: currentTheme.text }]}>
          {question.question}
        </Text>
        <View style={styles.optionsContainer}>
          {question.options.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.option,
                answers[currentQuestion] === index && {
                  backgroundColor: currentTheme.primary,
                  borderColor: currentTheme.primary,
                },
              ]}
              onPress={() => handleAnswer(index)}
            >
              <Text
                style={[
                  styles.optionText,
                  answers[currentQuestion] === index && styles.selectedOptionText,
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={[
            styles.nextButton,
            { backgroundColor: currentTheme.primary },
            answers[currentQuestion] === undefined && styles.disabledButton,
          ]}
          onPress={handleNext}
          disabled={answers[currentQuestion] === undefined}
        >
          <Text style={styles.nextButtonText}>
            {currentQuestion === quiz.questions.length - 1 ? 'Finish' : 'Next'}
          </Text>
          <Ionicons name="arrow-forward" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>
    );
  };

  const renderResult = () => {
    if (!result) return null;

    return (
      <ScrollView style={styles.resultContainer}>
        <View style={styles.scoreCircle}>
          <Text style={[styles.scoreText, { color: currentTheme.primary }]}>
            {result.percentage}%
          </Text>
          <Text style={styles.scoreLabel}>
            {result.score}/{result.total_questions} Correct
          </Text>
        </View>

        <View style={[styles.coinsEarned, { backgroundColor: currentTheme.accent + '30' }]}>
          <Ionicons name="star" size={24} color="#FFD700" />
          <Text style={styles.coinsText}>+{result.earned_coins} Coins Earned!</Text>
        </View>

        {result.earned_medals.length > 0 && (
          <View style={styles.medalsSection}>
            <Text style={styles.medalsTitle}>New Medals Earned!</Text>
            <View style={styles.medalsRow}>
              {result.earned_medals.map((medal) => (
                <MedalBadge key={medal.id} medal={medal} size="medium" showDetails />
              ))}
            </View>
          </View>
        )}

        <View style={styles.answersReview}>
          <Text style={styles.reviewTitle}>Review Your Answers</Text>
          {result.questions.map((q, index) => (
            <View key={q.id} style={styles.reviewItem}>
              <View style={styles.reviewHeader}>
                <Ionicons
                  name={result.user_answers[index] === q.correct_answer ? 'checkmark-circle' : 'close-circle'}
                  size={24}
                  color={result.user_answers[index] === q.correct_answer ? '#10B981' : '#EF4444'}
                />
                <Text style={styles.reviewQuestion} numberOfLines={2}>
                  {q.question}
                </Text>
              </View>
              {result.user_answers[index] !== q.correct_answer && (
                <Text style={styles.explanation}>{q.explanation}</Text>
              )}
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.closeButton, { backgroundColor: currentTheme.primary }]}
          onPress={handleClose}
        >
          <Text style={styles.closeButtonText}>Continue Watching</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: currentTheme.background }]}>
          <View style={[styles.header, { backgroundColor: currentTheme.primary }]}>
            <Text style={styles.headerTitle}>
              {result ? 'Quiz Results' : 'Knowledge Check'}
            </Text>
            {!isLoading && !result && (
              <TouchableOpacity onPress={handleClose} style={styles.closeIcon}>
                <Ionicons name="close" size={24} color="#FFF" />
              </TouchableOpacity>
            )}
          </View>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={currentTheme.primary} />
              <Text style={styles.loadingText}>Generating quiz questions...</Text>
            </View>
          ) : result ? (
            renderResult()
          ) : (
            renderQuiz()
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: width * 0.95,
    maxHeight: height * 0.9,
    borderRadius: 20,
    overflow: 'hidden',
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  closeIcon: {
    padding: 4,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  quizContainer: {
    padding: 20,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E5E5',
    borderRadius: 4,
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  questionCount: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  question: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    lineHeight: 26,
  },
  optionsContainer: {
    gap: 12,
  },
  option: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E5E5',
    backgroundColor: '#FFF',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
  },
  selectedOptionText: {
    color: '#FFF',
    fontWeight: '600',
  },
  nextButton: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  disabledButton: {
    opacity: 0.5,
  },
  nextButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resultContainer: {
    padding: 20,
  },
  scoreCircle: {
    alignItems: 'center',
    marginBottom: 20,
  },
  scoreText: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  scoreLabel: {
    fontSize: 16,
    color: '#666',
  },
  coinsEarned: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 20,
  },
  coinsText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  medalsSection: {
    marginBottom: 20,
  },
  medalsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  medalsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  answersReview: {
    marginBottom: 20,
  },
  reviewTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  reviewItem: {
    backgroundColor: '#FFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  reviewQuestion: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  explanation: {
    marginTop: 8,
    marginLeft: 32,
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  },
  closeButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  closeButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
