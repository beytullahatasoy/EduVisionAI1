import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Video, ResizeMode } from 'expo-av';
import Colors from '../constants/Colors';
import { useNavigation } from '@react-navigation/native';
import ApiService from '../services/ApiService';
import { useLanguage } from '../contexts/LanguageContext';

const { width, height } = Dimensions.get('window');

export const HearingAlphabetScreen: React.FC = () => {
  const [currentLetterIndex, setCurrentLetterIndex] = useState(0);
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showResult, setShowResult] = useState(false);
  const [completedLetters, setCompletedLetters] = useState<boolean[]>(new Array(26).fill(false));
  const [sessionCompletedLetters, setSessionCompletedLetters] = useState<Set<number>>(new Set());
  const [shuffledAlphabet, setShuffledAlphabet] = useState<string[]>([]);
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [currentVideoUrl, setCurrentVideoUrl] = useState<string | null>(null);

  // Backend'e puan kaydetme fonksiyonu
  const saveScoreToBackend = async (letter: string, points: number) => {
    try {
      const isLoggedIn = await ApiService.isLoggedIn();
      if (isLoggedIn) {
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          await ApiService.addScore(userId, 'hearing_alphabet', letter, points);
          console.log(`✅ Score saved: ${letter} = ${points} points`);
        }
      }
    } catch (error) {
      console.log('Puan kaydetme hatası:', error);
    }
  };

  // İşaret dili alfabesi harfleri ve OBS anahtarları
  const alphabetData = [
    { letter: 'A', videoKey: 'videos/letters/A.mp4' },
    { letter: 'B', videoKey: 'videos/letters/B.mp4' },
    { letter: 'C', videoKey: 'videos/letters/C.mp4' },
    { letter: 'D', videoKey: 'videos/letters/D.mp4' },
    { letter: 'E', videoKey: 'videos/letters/E.mp4' },
    { letter: 'F', videoKey: 'videos/letters/F.mp4' },
    { letter: 'G', videoKey: 'videos/letters/G.mp4' },
    { letter: 'H', videoKey: 'videos/letters/H.mp4' },
    { letter: 'I', videoKey: 'videos/letters/I.mp4' },
    { letter: 'J', videoKey: 'videos/letters/J.mp4' },
    { letter: 'K', videoKey: 'videos/letters/K.mp4' },
    { letter: 'L', videoKey: 'videos/letters/L.mp4' },
    { letter: 'M', videoKey: 'videos/letters/M.mp4' },
    { letter: 'N', videoKey: 'videos/letters/N.mp4' },
    { letter: 'O', videoKey: 'videos/letters/O.mp4' },
    { letter: 'P', videoKey: 'videos/letters/P.mp4' },
    { letter: 'Q', videoKey: 'videos/letters/Q.mp4' },
    { letter: 'R', videoKey: 'videos/letters/R.mp4' },
    { letter: 'S', videoKey: 'videos/letters/S.mp4' },
    { letter: 'T', videoKey: 'videos/letters/T.mp4' },
    { letter: 'U', videoKey: 'videos/letters/U.mp4' },
    { letter: 'V', videoKey: 'videos/letters/V.mp4' },
    { letter: 'W', videoKey: 'videos/letters/W.mp4' },
    { letter: 'X', videoKey: 'videos/letters/X.mp4' },
    { letter: 'Y', videoKey: 'videos/letters/Y.mp4' },
    { letter: 'Z', videoKey: 'videos/letters/Z.mp4' },
  ];

  // Alfabe harfleri (seçim için)
  const alphabet = [
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
    'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T',
    'U', 'V', 'W', 'X', 'Y', 'Z'
  ];

  // Alfabeyi karıştırma fonksiyonu
  const shuffleAlphabet = (alphabetArray: string[]) => {
    const shuffled = [...alphabetArray];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  useEffect(() => {
    const initScreen = async () => {
      setIsLoading(false);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      // Oturum sıfırla (anasayfadan geri dönüldüğünde)
      setSessionCompletedLetters(new Set());
      // Alfabeyi karıştır
      setShuffledAlphabet(shuffleAlphabet(alphabet));
      // ilk harfin videosu icin imzali url al
      try {
        const key = alphabetData[0].videoKey;
        const url = await ApiService.getSignedMediaUrl(key, 600);
        setCurrentVideoUrl(url);
      } catch (e) {
        console.log('Signed url error (init):', e);
      }
    };
    initScreen();
  }, []);

  // Harf degistikce imzali URL'yi yenile
  useEffect(() => {
    const loadUrl = async () => {
      try {
        const key = alphabetData[currentLetterIndex].videoKey;
        const url = await ApiService.getSignedMediaUrl(key, 600);
        setCurrentVideoUrl(url);
      } catch (e) {
        console.log('Signed url error (change):', e);
      }
    };
    loadUrl();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLetterIndex]);

  const handleLetterPress = async (letter: string) => {
    if (showResult) return; // Sonuç gösterilirken seçim yapılmasın

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedLetter(letter);

    const currentLetter = alphabetData[currentLetterIndex].letter;
    const isAnswerCorrect = letter === currentLetter;

    setIsCorrect(isAnswerCorrect);
    setShowResult(true);

    if (isAnswerCorrect) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      // Puanı güncelle - sadece bu oturumda daha önce yapılmamışsa
      if (!sessionCompletedLetters.has(currentLetterIndex)) {
        const newScore = score + 10;
        setScore(newScore);

        // Bu oturumda tamamlandı olarak işaretle
        setSessionCompletedLetters(prev => new Set(prev).add(currentLetterIndex));

        // Backend'e puanı kaydet (sadece giriş yapmış kullanıcılar için)
        saveScoreToBackend(alphabetData[currentLetterIndex].letter, 10);
      }

      // Tamamlanan harfleri işaretle (UI için)
      if (!completedLetters[currentLetterIndex]) {
        const newCompleted = [...completedLetters];
        newCompleted[currentLetterIndex] = true;
        setCompletedLetters(newCompleted);
      }

      // 1.5 saniye sonra otomatik olarak sonraki harfe geç
      setTimeout(() => {
        handleNextLetter();
      }, 1500);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      // Yanlış cevap verildiğinde sadece yanlış olduğunu göster, doğru cevabı gösterme
      // Kullanıcı tekrar deneyebilsin
      setTimeout(() => {
        setSelectedLetter(null);
        setIsCorrect(null);
        setShowResult(false);
      }, 750); // 2 saniye sonra tekrar deneme imkanı ver
    }
  };

  const handleNextLetter = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (currentLetterIndex < alphabetData.length - 1) {
      setCurrentLetterIndex(prev => prev + 1);
      setSelectedLetter(null);
      setIsCorrect(null);
      setShowResult(false);
      // Her yeni harfe geçişte alfabeyi tekrar karıştır
      setShuffledAlphabet(shuffleAlphabet(alphabet));
    } else {
      // Tüm harfler tamamlandı
      Alert.alert(
        t('common.correct'),
        `${t('hearing.alphabet.allCompleted') || "All letters completed!"} ${score}`,
        [
          {
            text: t('common.back'),
            onPress: () => {
              // @ts-ignore
              navigation.navigate('HearingHome' as never);
            }
          }
        ]
      );
    }
  };

  const handlePreviousLetter = async () => {
    if (currentLetterIndex > 0) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setCurrentLetterIndex(prev => prev - 1);
      setSelectedLetter(null);
      setIsCorrect(null);
      setShowResult(false);
      // Önceki harfe geçişte de alfabeyi karıştır
      setShuffledAlphabet(shuffleAlphabet(alphabet));
    }
  };

  const handleGoBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // @ts-ignore
    navigation.goBack();
  };

  const handleSkip = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    handleNextLetter();
  };

  if (isLoading) {
    return (
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.loadingContainer}
      >
        <SafeAreaView style={styles.loadingSafeArea}>
          <Text style={styles.loadingText}>Loading Sign Language Alphabet...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const currentLetter = alphabetData[currentLetterIndex];
  const progress = ((currentLetterIndex + 1) / alphabetData.length) * 100;

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleGoBack}
              accessible={true}
              accessibilityLabel="Back"
            >
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>

            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Sign Language Alphabet</Text>
              <Text style={styles.headerSubtitle}>
                {currentLetterIndex + 1} / {alphabetData.length} Letter
              </Text>
            </View>

            <View style={styles.scoreContainer}>
              <Text style={styles.scoreText}>Score: {score}</Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>%{Math.round(progress)}</Text>
          </View>

          {/* Navigation Buttons */}
          <View style={styles.navigationContainer}>
            <TouchableOpacity
              style={[
                styles.navButton,
                currentLetterIndex === 0 && styles.navButtonDisabled
              ]}
              onPress={handlePreviousLetter}
              disabled={currentLetterIndex === 0}
              accessible={true}
              accessibilityLabel="Previous letter"
            >
              <Text style={[
                styles.navButtonText,
                currentLetterIndex === 0 && styles.navButtonTextDisabled
              ]}>‹ Previous</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navButton}
              onPress={handleSkip}
              accessible={true}
              accessibilityLabel="Skip"
            >
              <Text style={styles.navButtonText}>Skip ›</Text>
            </TouchableOpacity>
          </View>

          {/* Video Section */}
          <View style={styles.videoContainer}>
            <Text style={styles.videoTitle}>Watch the Video</Text>
            <View style={styles.videoWrapper}>
              <Video
                source={{ uri: currentVideoUrl || '' }}
                style={styles.video}
                shouldPlay
                isLooping
                resizeMode={ResizeMode.CONTAIN}
                useNativeControls={false}
              />
            </View>
          </View>

          {/* Question Section */}
          <View style={styles.questionContainer}>
            <Text style={styles.questionTitle}>Which letter does this sign represent?</Text>

            {showResult && (
              <View style={styles.resultContainer}>
                <View style={[
                  styles.resultBox,
                  isCorrect ? styles.correctResult : styles.incorrectResult
                ]}>
                  <Text style={styles.resultIcon}>
                    {isCorrect ? '✅' : '❌'}
                  </Text>
                  <Text style={styles.resultText}>
                    {isCorrect ? (t('hearing.alphabet.correct') || "Correct") : (t('hearing.alphabet.incorrect') || "Incorrect")}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Alphabet Selection */}
          <View style={styles.alphabetContainer}>
            <Text style={styles.alphabetTitle}>Select Letter</Text>
            <View style={styles.alphabetGrid}>
              {shuffledAlphabet.map((letter) => (
                <TouchableOpacity
                  key={letter}
                  style={[
                    styles.letterButton,
                    selectedLetter === letter && styles.selectedLetterButton,
                    selectedLetter === letter && isCorrect === true && styles.correctLetterButton,
                    selectedLetter === letter && isCorrect === false && styles.incorrectLetterButton
                  ]}
                  onPress={() => handleLetterPress(letter)}
                  disabled={showResult}
                  accessible={true}
                  accessibilityLabel={`Letter ${letter}`}
                >
                  <Text style={[
                    styles.letterText,
                    selectedLetter === letter && styles.selectedLetterText,
                    selectedLetter === letter && isCorrect === true && styles.correctLetterText,
                    selectedLetter === letter && isCorrect === false && styles.incorrectLetterText
                  ]}>
                    {letter}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Completed Letters Indicator */}
          <View style={styles.completedContainer}>
            <Text style={styles.completedTitle}>{t('hearing.alphabet.completedLetters') || "Completed Letters"}</Text>
            <View style={styles.lettersGrid}>
              {alphabetData.map((item, index) => (
                <View
                  key={item.letter}
                  style={[
                    styles.letterIndicator,
                    completedLetters[index] && styles.completedLetter,
                    index === currentLetterIndex && styles.currentLetter
                  ]}
                >
                  <Text style={[
                    styles.letterIndicatorText,
                    completedLetters[index] && styles.completedLetterText,
                    index === currentLetterIndex && styles.currentLetterText
                  ]}>
                    {item.letter}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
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
  },
  scrollContent: {
    paddingBottom: 40,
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
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backIcon: {
    fontSize: 40,
    color: '#fff',
    fontWeight: '700',
    lineHeight: 40,
    textAlign: 'center',
    includeFontPadding: false,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginTop: 4,
  },
  scoreContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },

  // Progress
  progressContainer: {
    paddingHorizontal: 24,
    marginBottom: 20,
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
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginTop: 8,
  },

  // Navigation
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  navButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    minWidth: 100,
    alignItems: 'center',
  },
  navButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  navButtonTextDisabled: {
    color: 'rgba(255, 255, 255, 0.5)',
  },

  // Video Section
  videoContainer: {
    paddingHorizontal: 24,
    marginBottom: 30,
  },
  videoTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  videoWrapper: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  video: {
    width: width - 80,
    height: 200,
    borderRadius: 12,
  },

  // Question Section
  questionContainer: {
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  questionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  resultContainer: {
    marginTop: 16,
  },
  resultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  correctResult: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  incorrectResult: {
    backgroundColor: 'rgba(244, 67, 54, 0.2)',
    borderWidth: 2,
    borderColor: '#F44336',
  },
  resultIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  resultText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },

  // Alphabet Selection
  alphabetContainer: {
    paddingHorizontal: 24,
    marginBottom: 30,
  },
  alphabetTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  alphabetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  letterButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedLetterButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderColor: '#FFD700',
  },
  correctLetterButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  incorrectLetterButton: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  letterText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  selectedLetterText: {
    color: '#FFD700',
  },
  correctLetterText: {
    color: '#fff',
  },
  incorrectLetterText: {
    color: '#fff',
  },

  // Completed Letters
  completedContainer: {
    paddingHorizontal: 24,
  },
  completedTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  lettersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  letterIndicator: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  completedLetter: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  currentLetter: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
  },
  letterIndicatorText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  completedLetterText: {
    color: '#fff',
  },
  currentLetterText: {
    color: '#FFD700',
  },
});