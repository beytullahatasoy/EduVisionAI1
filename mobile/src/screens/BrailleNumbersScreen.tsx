import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import TTSService from '../services/TTSService';
import ApiService from '../services/ApiService';
import Colors from '../constants/Colors';
import { BRAILLE_NUMBERS, BRAILLE_POSITIONS, BrailleNumberItem } from '../constants/BrailleNumbersData';
import { useLanguage } from '../contexts/LanguageContext';
import { getBrailleNumberAudioDescription, getBrailleNumberDescription } from '../utils/getBrailleNumberText';

const BrailleNumbersScreen: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedDots, setSelectedDots] = useState<boolean[]>([false, false, false, false, false, false]);
  const [completedNumbers, setCompletedNumbers] = useState<boolean[]>(Array(BRAILLE_NUMBERS.length).fill(false));
  const [score, setScore] = useState(0);
  const [helpTapCount, setHelpTapCount] = useState(0);
  const [lastActivityTime, setLastActivityTime] = useState(Date.now());
  const [sessionCompletedNumbers, setSessionCompletedNumbers] = useState<Set<number>>(new Set());
  const navigation = useNavigation();
  const { t, language } = useLanguage();

  const current = BRAILLE_NUMBERS[currentIndex];

  useEffect(() => {
    if (!current) return;
    TTSService.stop();
    setSelectedDots([false, false, false, false, false, false]);
    setTimeout(() => {
      const audioDesc = getBrailleNumberAudioDescription(current.symbol, language);
      TTSService.speakQuick(`${current.symbol}. ${audioDesc}`);
      setLastActivityTime(Date.now());
    }, 300);
  }, [currentIndex]);

  // Ekrana her girildiğinde oturum sıfırla (anasayfadan geri dönüldüğünde)
  useEffect(() => {
    // TTS dilini güncelle
    TTSService.setLanguage(language);

    setSessionCompletedNumbers(new Set());
  }, [language]);

  // Geri jesti/donanım geri tuşu dahil ekrandan ayrılırken TTS duyurusu yap
  useEffect(() => {
    // @ts-ignore
    const unsubscribe = navigation.addListener('beforeRemove', () => {
      TTSService.speak(t('braille.home.returningHome'));
    });
    return unsubscribe;
  }, [navigation, language]);

  useEffect(() => {
    const checkInactivity = () => {
      const now = Date.now();
      const timeSinceLastActivity = now - lastActivityTime;

      if (timeSinceLastActivity >= 20000) {
        const isNumberComplete = current?.pattern.every((shouldBeSelected, index) => {
          if (shouldBeSelected) {
            return selectedDots[index];
          }
          return true;
        });

        if (!isNumberComplete && current) {
          const audioDesc = getBrailleNumberAudioDescription(current.symbol, language);
          TTSService.speakQuick(`${t('braille.alphabet.reminder')}: ${current.symbol}. ${audioDesc}`);
          setLastActivityTime(Date.now());
        }
      }
    };

    const timeoutId = setTimeout(checkInactivity, 20000);
    return () => clearTimeout(timeoutId);
  }, [lastActivityTime, current, selectedDots]);

  const handlePress = async (dotIndex: number) => {
    if (!current) return;

    handleHelpTap();

    const isCorrect = current.pattern[dotIndex];
    if (isCorrect) {
      setLastActivityTime(Date.now());
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      const next = [...selectedDots];
      next[dotIndex] = true;
      setSelectedDots(next);

      TTSService.speakQuick(`${dotIndex + 1}. nokta!`);

      setTimeout(() => {
        checkIfComplete(next);
      }, 200);
    }
  };

  const saveScoreToBackend = async (symbol: string, points: number) => {
    try {
      const isLoggedIn = await ApiService.isLoggedIn();
      if (isLoggedIn) {
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          await ApiService.addScore(userId, 'numbers', symbol, points);
          console.log(`✅ Score saved: ${symbol} = ${points} points`);
        }
      }
    } catch (error) {
      console.log('Score save error:', error);
      // Hata durumunda da devam et, kullanıcı deneyimini bozma
    }
  };

  const checkIfComplete = async (newSelectedDots: boolean[]) => {
    if (!current) return;

    const isComplete = current.pattern.every((shouldBeSelected, index) => {
      if (shouldBeSelected) {
        return newSelectedDots[index];
      }
      return true;
    });

    if (isComplete) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      TTSService.speakQuick(`${current.symbol} ${t('braille.numbers.completed')}!`);

      // Puanı güncelle - sadece bu oturumda daha önce yapılmamışsa
      if (!sessionCompletedNumbers.has(currentIndex)) {
        const newScore = score + 10;
        setScore(newScore);

        // Bu oturumda tamamlandı olarak işaretle
        setSessionCompletedNumbers(prev => new Set(prev).add(currentIndex));

        // Backend'e puanı kaydet (sadece giriş yapmış kullanıcılar için)
        saveScoreToBackend(current.symbol, 10);
      }

      // Completed numbers'ı güncelle (UI için)
      if (!completedNumbers[currentIndex]) {
        const updated = [...completedNumbers];
        updated[currentIndex] = true;
        setCompletedNumbers(updated);
      }

      setTimeout(() => {
        moveToNext();
      }, 1500);
    }
  };

  const moveToNext = () => {
    if (currentIndex < BRAILLE_NUMBERS.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      setSelectedDots([false, false, false, false, false, false]);
      setHelpTapCount(0);

      setTimeout(() => {
        const nextNumber = BRAILLE_NUMBERS[nextIndex];
        TTSService.speakQuick(`${nextNumber.symbol}. ${nextNumber.audioDescription}`);
        setLastActivityTime(Date.now());
      }, 300);
    } else {
      finishLesson();
    }
  };

  const finishLesson = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    TTSService.speakQuick(`Congratulations! Your score is ${score}. Returning to home.`);
    setTimeout(() => {
      navigation.goBack();
    }, 2000);
  };

  const handleHelpTap = () => {
    setLastActivityTime(Date.now());
    const newTapCount = helpTapCount + 1;
    setHelpTapCount(newTapCount);

    if (newTapCount >= 5) {
      if (current) {
        const audioDesc = getBrailleNumberAudioDescription(current.symbol, 'en');
        const descText = getBrailleNumberDescription(current.symbol, 'en');
        TTSService.speakQuick(`${t('common.hint') || "Hint"}: ${current.symbol}. ${audioDesc}`);
      }
      setHelpTapCount(0);
    } else {
      setTimeout(() => {
        setHelpTapCount(prevCount => {
          if (prevCount === newTapCount) {
            return 0;
          }
          return prevCount;
        });
      }, 3000);
    }
  };

  const goToPrevious = () => {
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      setCurrentIndex(prevIndex);
      setSelectedDots([false, false, false, false, false, false]);
      setHelpTapCount(0);
      setTimeout(() => {
        const prevNumber = BRAILLE_NUMBERS[prevIndex];
        TTSService.speakQuick(`${prevNumber.symbol}. ${prevNumber.audioDescription}`);
        setLastActivityTime(Date.now());
      }, 200);
    } else {
      TTSService.speakQuick('First number. No previous number.');
    }
  };

  const goToNext = () => {
    if (currentIndex < BRAILLE_NUMBERS.length - 1) {
      moveToNext();
    } else {
      TTSService.speakQuick('Last number. No next number.');
    }
  };

  const goBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.goBack();
  };

  if (!current) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Loading numbers...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={goBack} accessibilityLabel={t('common.back')}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{t('braille.numbers.title') || "Braille Numbers"}</Text>
          <Text style={styles.progressText}>{currentIndex + 1} / {BRAILLE_NUMBERS.length}</Text>
        </View>

        <View style={styles.headerRightButtons}>
          <TouchableOpacity style={styles.navCircle} onPress={goToPrevious} accessibilityLabel={t('braille.numbers.previousNumber')}>
            <Text style={styles.navIcon}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navCircle} onPress={goToNext} accessibilityLabel={t('braille.numbers.nextNumber')}>
            <Text style={styles.navIcon}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.repeatButton} onPress={() => { const audioDesc = getBrailleNumberAudioDescription(current.symbol, language); TTSService.speakQuick(`${current.symbol}. ${audioDesc}`); setLastActivityTime(Date.now()); }} accessibilityLabel={t('braille.numbers.repeatListen')}>
            <Text style={styles.repeatIcon}>🔁</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.letterSection} onPress={() => { handleHelpTap(); const audioDesc = getBrailleNumberAudioDescription(current.symbol, 'en'); TTSService.speakQuick(`${current.symbol}. ${audioDesc}`); setLastActivityTime(Date.now()); }}>
        <Text style={styles.current}>{current.symbol}</Text>
        <Text style={styles.desc}>{getBrailleNumberDescription(current.symbol, 'en')}</Text>
        <Text style={styles.scoreText}>{t('common.score')}: {score}</Text>
      </TouchableOpacity>

      <View style={styles.brailleContainer}>
        <TouchableOpacity onPress={handleHelpTap} activeOpacity={0.8}>
          <Text style={styles.gridTitle}>{t('braille.numbers.touchDots') || "Touch Braille Dots"}</Text>
        </TouchableOpacity>

        <View style={styles.brailleGrid}>
          {/* Sol sütun (1,2,3) */}
          <View style={styles.column}>
            {[0, 1, 2].map((dotIndex) => (
              <TouchableOpacity
                key={dotIndex}
                style={[
                  styles.brailleDot,
                  selectedDots[dotIndex] && styles.brailleDotSelected,
                  current.pattern[dotIndex] && styles.brailleDotCorrect
                ]}
                onPress={() => handlePress(dotIndex)}
                accessible={true}
                accessibilityLabel={`${BRAILLE_POSITIONS[dotIndex].label}`}
              >
                <Text style={styles.dotNumber}>{dotIndex + 1}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Sağ sütun (4,5,6) */}
          <View style={styles.column}>
            {[3, 4, 5].map((dotIndex) => (
              <TouchableOpacity
                key={dotIndex}
                style={[
                  styles.brailleDot,
                  selectedDots[dotIndex] && styles.brailleDotSelected,
                  current.pattern[dotIndex] && styles.brailleDotCorrect
                ]}
                onPress={() => handlePress(dotIndex)}
                accessible={true}
                accessibilityLabel={`${BRAILLE_POSITIONS[dotIndex].label}`}
              >
                <Text style={styles.dotNumber}>{dotIndex + 1}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.bottomSpace} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  loadingText: { fontSize: 20, fontWeight: '600', color: Colors.textPrimary, textAlign: 'center', marginTop: 100 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 40, paddingBottom: 10 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.cardBackground, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  backIcon: { fontSize: 28, color: Colors.textPrimary, fontWeight: '700', lineHeight: 28, textAlign: 'center' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '600', color: Colors.textPrimary },
  progressText: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  headerRightButtons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.cardBackground, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.borderLight },
  navIcon: { fontSize: 20, fontWeight: '700', color: Colors.textPrimary, lineHeight: 20 },
  repeatButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.warning, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  repeatIcon: { fontSize: 20 },
  letterSection: { alignItems: 'center', paddingVertical: 15, backgroundColor: Colors.cardBackground, marginHorizontal: 20, borderRadius: 12, elevation: 2, marginBottom: 20 },
  current: { fontSize: 48, fontWeight: '800', color: Colors.primary, marginBottom: 4 },
  desc: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', marginBottom: 8, paddingHorizontal: 15 },
  scoreText: { fontSize: 14, fontWeight: '600', color: Colors.success },
  brailleContainer: { flex: 1, alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  gridTitle: { fontSize: 16, fontWeight: '600', color: Colors.textPrimary, marginBottom: 20, textAlign: 'center' },
  brailleGrid: { flexDirection: 'row', justifyContent: 'center', gap: 80 },
  column: { alignItems: 'center', gap: 40 },
  brailleDot: { width: 140, height: 140, borderRadius: 70, backgroundColor: Colors.cardBackground, borderWidth: 5, borderColor: Colors.borderLight, alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  brailleDotSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary, elevation: 6 },
  brailleDotCorrect: { borderColor: Colors.success, borderWidth: 5 },
  dotNumber: { fontSize: 36, fontWeight: '800', color: Colors.textSecondary, textAlign: 'center', lineHeight: 40, includeFontPadding: false, textAlignVertical: 'center' },
  bottomSpace: { paddingBottom: 30 },
});

export default BrailleNumbersScreen;


