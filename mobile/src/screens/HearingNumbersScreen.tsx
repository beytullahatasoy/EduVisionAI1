import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Video, ResizeMode } from 'expo-av';
import * as Haptics from 'expo-haptics';
import Colors from '../constants/Colors';
import { useNavigation } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import ApiService from '../services/ApiService';
import { useLanguage } from '../contexts/LanguageContext';

const { width } = Dimensions.get('window');

export const HearingNumbersScreen: React.FC = () => {
  const [currentNumberIndex, setCurrentNumberIndex] = useState<number>(0);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showResult, setShowResult] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [completedNumbers, setCompletedNumbers] = useState<boolean[]>(new Array(10).fill(false));
  const [sessionCompletedNumbers, setSessionCompletedNumbers] = useState<Set<number>>(new Set());
  const [shuffledNumbers, setShuffledNumbers] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLanguage();
  const [currentVideoUrl, setCurrentVideoUrl] = useState<string | null>(null);
  const navigation = useNavigation();

  // İşaret dili sayıları - OBS anahtarları (imzalı URL ile alınacak)
  const numbersData = [
    { number: 0, videoKey: 'videos/number/0.mp4' },
    { number: 1, videoKey: 'videos/number/1.mp4' },
    { number: 2, videoKey: 'videos/number/2.mp4' },
    { number: 3, videoKey: 'videos/number/3.mp4' },
    { number: 4, videoKey: 'videos/number/4.mp4' },
    { number: 5, videoKey: 'videos/number/5.mp4' },
    { number: 6, videoKey: 'videos/number/6.mp4' },
    { number: 7, videoKey: 'videos/number/7.mp4' },
    { number: 8, videoKey: 'videos/number/8.mp4' },
    { number: 9, videoKey: 'videos/number/9.mp4' },
  ];

  const numbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  // Fisher-Yates shuffle algoritması
  const shuffleNumbers = (numbers: number[]): number[] => {
    const shuffled = [...numbers];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  useEffect(() => {
    const initScreen = async () => {
      setIsLoading(false);
      // Puanı sıfırla - her açılışta 0'dan başla
      setScore(0);
      // Sayıları karıştır
      setShuffledNumbers(shuffleNumbers(numbers));
      // ilk videonun imzalı URL'ini al
      try {
        const url = await ApiService.getSignedMediaUrl(numbersData[0].videoKey, 600);
        setCurrentVideoUrl(url);
      } catch (e) { console.log('numbers signed url init error', e); }
    };
    initScreen();
  }, []);

  // index değiştikçe URL’yi yenile
  useEffect(() => {
    const load = async () => {
      try {
        const url = await ApiService.getSignedMediaUrl(numbersData[currentNumberIndex].videoKey, 600);
        setCurrentVideoUrl(url);
      } catch (e) { console.log('numbers signed url change error', e); }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentNumberIndex]);


  const handleNumberPress = async (number: number) => {
    if (showResult) return;

    setSelectedNumber(number);
    setShowResult(true);

    const isAnswerCorrect = number === numbersData[currentNumberIndex].number;
    setIsCorrect(isAnswerCorrect);

    if (isAnswerCorrect) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      if (!sessionCompletedNumbers.has(currentNumberIndex)) {
        const newScore = score + 10;
        setScore(newScore);
        setSessionCompletedNumbers(prev => new Set(prev).add(currentNumberIndex));
        saveScoreToBackend(numbersData[currentNumberIndex].number, 10);
      }

      if (!completedNumbers[currentNumberIndex]) {
        const newCompleted = [...completedNumbers];
        newCompleted[currentNumberIndex] = true;
        setCompletedNumbers(newCompleted);
      }

      setTimeout(() => {
        handleNextNumber();
      }, 1500);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTimeout(() => {
        setSelectedNumber(null);
        setIsCorrect(null);
        setShowResult(false);
      }, 750);
    }
  };

  const handleNextNumber = () => {
    if (currentNumberIndex < numbersData.length - 1) {
      setCurrentNumberIndex(currentNumberIndex + 1);
      setSelectedNumber(null);
      setIsCorrect(null);
      setShowResult(false);
      setShuffledNumbers(shuffleNumbers(numbers));
    }
  };

  const handlePreviousNumber = () => {
    if (currentNumberIndex > 0) {
      setCurrentNumberIndex(currentNumberIndex - 1);
      setSelectedNumber(null);
      setIsCorrect(null);
      setShowResult(false);
      setShuffledNumbers(shuffleNumbers(numbers));
    }
  };

  const saveScoreToBackend = async (number: number, points: number) => {
    try {
      const isLoggedIn = await ApiService.isLoggedIn();
      if (isLoggedIn) {
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          await ApiService.addScore(userId, 'hearing_numbers', number.toString(), points);
          console.log(`✅ Score saved: ${number} = ${points} points`);
        }
      }
    } catch (error) {
      console.log('Puan kaydetme hatası:', error);
    }
  };

  const handleGoBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // @ts-ignore
    navigation.goBack();
  };

  if (isLoading) {
    return (
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.loadingContainer}
      >
        <SafeAreaView style={styles.loadingSafeArea}>
          <Text style={styles.loadingText}>Loading Sign Language Numbers...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleGoBack}
            accessible={true}
            accessibilityLabel="Back"
            accessibilityRole="button"
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Sign Language Numbers</Text>

          <View style={styles.headerRight}>
            <Text style={styles.headerScore}>Score: {score}</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${((currentNumberIndex + 1) / numbersData.length) * 100}%` }
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {currentNumberIndex + 1} / {numbersData.length}
          </Text>
        </View>

        {/* Video Player */}
        <View style={styles.videoContainer}>
          <Video
            source={{ uri: currentVideoUrl || '' }}
            style={styles.video}
            shouldPlay
            isLooping
            resizeMode={ResizeMode.CONTAIN}
            useNativeControls={false}
          />
        </View>

        {/* Question */}
        <View style={styles.questionContainer}>
          <Text style={styles.questionText}>
            Which number is shown in this video?
          </Text>
        </View>

        {/* Numbers Grid */}
        <View style={styles.numbersGrid}>
          {shuffledNumbers.map((number) => (
            <TouchableOpacity
              key={number}
              style={[
                styles.numberButton,
                selectedNumber === number && styles.selectedNumberButton,
                selectedNumber === number && isCorrect === true && styles.correctNumberButton,
                selectedNumber === number && isCorrect === false && styles.incorrectNumberButton
              ]}
              onPress={() => handleNumberPress(number)}
              disabled={showResult}
              accessible={true}
              accessibilityLabel={`Number ${number}`}
            >
              <Text style={[
                styles.numberText,
                selectedNumber === number && styles.selectedNumberText,
                selectedNumber === number && isCorrect === true && styles.correctNumberText,
                selectedNumber === number && isCorrect === false && styles.incorrectNumberText
              ]}>
                {number}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Result Message */}
        {showResult && (
          <View style={styles.resultContainer}>
            <Text style={[
              styles.resultText,
              isCorrect ? styles.correctResultText : styles.incorrectResultText
            ]}>
              {isCorrect ? (t('hearing.numbers.correct') || "Correct") : (t('hearing.numbers.incorrect') || "Incorrect")}
            </Text>
          </View>
        )}

        {/* Navigation Buttons */}
        <View style={styles.navigationContainer}>
          <TouchableOpacity
            style={[
              styles.navButton,
              currentNumberIndex === 0 && styles.disabledButton
            ]}
            onPress={handlePreviousNumber}
            disabled={currentNumberIndex === 0}
            accessible={true}
            accessibilityLabel="Previous number"
          >
            <Text style={[
              styles.navButtonText,
              currentNumberIndex === 0 && styles.disabledButtonText
            ]}>
              ← Previous
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.navButton,
              currentNumberIndex === numbersData.length - 1 && styles.disabledButton
            ]}
            onPress={handleNextNumber}
            disabled={currentNumberIndex === numbersData.length - 1}
            accessible={true}
            accessibilityLabel="Next number"
          >
            <Text style={[
              styles.navButtonText,
              currentNumberIndex === numbersData.length - 1 && styles.disabledButtonText
            ]}>
              Next →
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
  },
  loadingSafeArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingTop: 50,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  backButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerRight: {
    width: 80,
    alignItems: 'flex-end',
  },
  headerScore: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'right',
  },

  // Progress Bar
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  progressBar: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFD700',
    borderRadius: 4,
  },
  progressText: {
    textAlign: 'center',
    marginTop: 8,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '600',
  },


  // Video Container
  videoContainer: {
    height: 200,
    marginHorizontal: 20,
    marginVertical: 10,
    backgroundColor: '#000',
    borderRadius: 15,
    overflow: 'hidden',
  },
  video: {
    flex: 1,
  },

  // Question
  questionContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },

  // Numbers Grid
  numbersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingVertical: 10,
    justifyContent: 'space-between',
  },
  numberButton: {
    width: (width - 80) / 5,
    height: (width - 80) / 5,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedNumberButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderColor: '#FFD700',
  },
  correctNumberButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  incorrectNumberButton: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  numberText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  selectedNumberText: {
    color: '#FFD700',
  },
  correctNumberText: {
    color: '#fff',
  },
  incorrectNumberText: {
    color: '#fff',
  },

  // Result Message
  resultContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  resultText: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  correctResultText: {
    color: '#4CAF50',
  },
  incorrectResultText: {
    color: '#F44336',
  },

  // Navigation
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  navButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    minWidth: 120,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  disabledButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  navButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButtonText: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
});
