import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import TTSService from '../services/TTSService';
import ApiService from '../services/ApiService';
import Colors from '../constants/Colors';
import { BRAILLE_ALPHABET, BrailleLetter, BRAILLE_POSITIONS } from '../constants/BrailleData';
import { useLanguage } from '../contexts/LanguageContext';

export const BrailleAlphabetScreen: React.FC = () => {
  const [currentLetterIndex, setCurrentLetterIndex] = useState(0);
  const [selectedDots, setSelectedDots] = useState<boolean[]>([false, false, false, false, false, false]);
  const [completedLetters, setCompletedLetters] = useState<boolean[]>(Array(BRAILLE_ALPHABET.length).fill(false));
  const [isLearningMode, setIsLearningMode] = useState(true); // true = öğrenme, false = test
  const [score, setScore] = useState(0);
  const [helpTapCount, setHelpTapCount] = useState(0); // Yardım için dokunma sayısı
  const [lastActivityTime, setLastActivityTime] = useState(Date.now()); // Son aktivite zamanı
  const [sessionCompletedLetters, setSessionCompletedLetters] = useState<Set<number>>(new Set());
  const navigation = useNavigation();
  const { t, language } = useLanguage();

  const currentLetter = BRAILLE_ALPHABET[currentLetterIndex];

  useEffect(() => {
    // TTS dilini güncelle
    TTSService.setLanguage(language);

    // Ekrana girildiğinde direkt A harfinin tanımından başla
    TTSService.stop();
    introduceCurrentLetter();
    setLastActivityTime(Date.now());
    // Oturum sıfırla (anasayfadan geri dönüldüğünde)
    setSessionCompletedLetters(new Set());
  }, [language]);

  // Geri jesti/donanım geri tuşu dahil ekrandan ayrılırken TTS duyurusu yap
  useEffect(() => {
    // @ts-ignore
    const unsubscribe = navigation.addListener('beforeRemove', () => {
      TTSService.speak(t('braille.alphabet.returningHome'));
    });
    return unsubscribe;
  }, [navigation, language]);

  // 20 saniye otomatik hatırlatma sistemi - döngü önlemeli
  useEffect(() => {
    const checkInactivity = () => {
      const now = Date.now();
      const timeSinceLastActivity = now - lastActivityTime;

      // 20 saniye geçtiyse ve harf henüz tamamlanmadıysa hatırlat
      if (timeSinceLastActivity >= 20000) {
        const isLetterComplete = currentLetter?.pattern.every((shouldBeSelected, index) => {
          if (shouldBeSelected) {
            return selectedDots[index];
          }
          return true;
        });

        if (!isLetterComplete && currentLetter) {
          console.log('20 saniye hatırlatma veriliyor'); // Debug
          TTSService.speakQuick(`${t('braille.alphabet.reminder') || "Reminder"}: Letter ${currentLetter.letter}. ${currentLetter.audioDescription}`);
          setLastActivityTime(Date.now()); // Hatırlatmadan sonra zamanı sıfırla - döngüyü önler
        }
      }
    };

    // 20 saniye geçmişse tek seferlik kontrol
    const timeoutId = setTimeout(checkInactivity, 20000);

    return () => clearTimeout(timeoutId);
  }, [lastActivityTime, currentLetter, selectedDots]);

  const introduceCurrentLetter = async () => {
    if (!currentLetter) return;

    // Güçlü titreşim - yeni harf
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    // Kısa tanıtım
    TTSService.speakQuick(`Letter ${currentLetter.letter}. ${currentLetter.audioDescription}`);
  };

  const handleDotPress = async (dotIndex: number) => {
    if (!currentLetter) return;

    handleHelpTap(); // Yardım sayacını artır

    // Sadece doğru noktalara titreşim ver
    const isCorrectDot = currentLetter.pattern[dotIndex];

    if (isCorrectDot) {
      // Doğru nokta - güçlü titreşim
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      const newSelectedDots = [...selectedDots];
      newSelectedDots[dotIndex] = true; // Sadece açma, kapama yok
      setSelectedDots(newSelectedDots);

      // Çok kısa sesli geri bildirim
      TTSService.speakQuick(`Dot ${dotIndex + 1}!`); // Only number

      // Tüm doğru noktalar seçildi mi kontrol et
      setTimeout(() => {
        checkIfLetterComplete(newSelectedDots);
      }, 200); // Kısa gecikme - ses çakışmasını önler
    } else {
      // Yanlış nokta - sessiz, titreşim yok
      // Hiçbir şey yapma, kullanıcı titreşim olmadığını fark edecek
    }
  };

  const saveScoreToBackend = async (letter: string, points: number) => {
    try {
      const isLoggedIn = await ApiService.isLoggedIn();
      if (isLoggedIn) {
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          await ApiService.addScore(userId, 'alphabet', letter, points);
          console.log(`✅ Score saved: ${letter} = ${points} points`);
        }
      }
    } catch (error) {
      console.log('Score save error:', error);
      // Hata durumunda da devam et, kullanıcı deneyimini bozma
    }
  };

  const checkIfLetterComplete = async (newSelectedDots: boolean[]) => {
    if (!currentLetter) return;

    // Tüm doğru noktalar seçildi mi kontrol et
    const isComplete = currentLetter.pattern.every((shouldBeSelected, index) => {
      if (shouldBeSelected) {
        return newSelectedDots[index]; // Doğru nokta seçilmiş olmalı
      }
      return true; // Yanlış noktalar önemli değil
    });

    if (isComplete) {
      // Harf tamamlandı - başarı titreşimi
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Çok kısa tebrik
      TTSService.speakQuick(`${currentLetter.letter} ${t('braille.alphabet.completed') || "completed"}!`);

      // Puanı güncelle - sadece bu oturumda daha önce yapılmamışsa
      if (!sessionCompletedLetters.has(currentLetterIndex)) {
        const newScore = score + 10;
        setScore(newScore);

        // Bu oturumda tamamlandı olarak işaretle
        setSessionCompletedLetters(prev => new Set(prev).add(currentLetterIndex));

        // Backend'e puanı kaydet (sadece giriş yapmış kullanıcılar için)
        saveScoreToBackend(currentLetter.letter, 10);
      }

      // Completed letters'ı güncelle (UI için)
      if (!completedLetters[currentLetterIndex]) {
        const updatedCompleted = [...completedLetters];
        updatedCompleted[currentLetterIndex] = true;
        setCompletedLetters(updatedCompleted);
      }

      // 1.5 saniye sonra bir sonraki harfe geç (daha hızlı)
      setTimeout(() => {
        moveToNextLetter();
      }, 1500);
    }
  };


  const moveToNextLetter = () => {
    if (currentLetterIndex < BRAILLE_ALPHABET.length - 1) {
      const nextIndex = currentLetterIndex + 1;
      const nextLetter = BRAILLE_ALPHABET[nextIndex];

      setCurrentLetterIndex(nextIndex);
      setSelectedDots([false, false, false, false, false, false]);
      setHelpTapCount(0); // Yardım sayacını sıfırla

      // Yeni harfi kısaca tanıt - hemen
      setTimeout(() => {
        TTSService.speakQuick(`Letter ${nextLetter.letter}. ${nextLetter.audioDescription}`);
        setLastActivityTime(Date.now()); // Aktivite zamanını güncelle
      }, 300);
    } else {
      // Tüm harfler tamamlandı
      finishLesson();
    }
  };

  const finishLesson = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    TTSService.speakQuick(`${t('braille.alphabet.congratulations') || "Congratulations"} ${score}. ${t('braille.alphabet.returningHomePage') || "Returning to home"}`);

    setTimeout(() => {
      // @ts-ignore
      navigation.goBack();
    }, 2000);
  };

  const handleGoBack = async () => {
    handleHelpTap(); // Yardım sayacını artır
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // @ts-ignore
    navigation.goBack();
  };

  const showHint = async () => {
    if (!currentLetter) return;

    handleHelpTap(); // Yardım sayacını artır
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Hızlı ipucu - senkronize
    TTSService.speakQuick(currentLetter.audioDescription);
  };

  // 5 dokunma yardım sistemi - geliştirilmiş
  const handleHelpTap = () => {
    setLastActivityTime(Date.now()); // Aktivite güncelle

    const newTapCount = helpTapCount + 1;
    setHelpTapCount(newTapCount);

    console.log(`Yardım dokunma: ${newTapCount}/5`); // Debug için

    if (newTapCount >= 5) {
      // 5 dokunma tamamlandı - yardım ver
      if (currentLetter) {
        TTSService.speakQuick(`Hint: Letter ${currentLetter.letter}. ${currentLetter.audioDescription}`);
      }
      setHelpTapCount(0); // Sayacı sıfırla
    } else {
      // 3 saniye sonra sayacı sıfırla (eğer 5'e ulaşmazsa)
      setTimeout(() => {
        setHelpTapCount(prevCount => {
          if (prevCount === newTapCount) {
            return 0; // Sadece aynı sayaçsa sıfırla
          }
          return prevCount; // Değişmişse dokunma
        });
      }, 3000);
    }
  };

  // Önceki/Sonraki harfe geçiş
  const goToPreviousLetter = () => {
    if (currentLetterIndex > 0) {
      const prevIndex = currentLetterIndex - 1;
      setCurrentLetterIndex(prevIndex);
      setSelectedDots([false, false, false, false, false, false]);
      setHelpTapCount(0);
      setTimeout(() => {
        const prevLetter = BRAILLE_ALPHABET[prevIndex];
        TTSService.speakQuick(`Letter ${prevLetter.letter}. ${prevLetter.audioDescription}`);
        setLastActivityTime(Date.now());
      }, 200);
    } else {
      TTSService.speakQuick('First letter. No previous letter.');
    }
  };

  const goToNextLetter = () => {
    if (currentLetterIndex < BRAILLE_ALPHABET.length - 1) {
      moveToNextLetter();
    } else {
      TTSService.speakQuick('Last letter. No next letter.');
    }
  };

  if (!currentLetter) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Loading letters...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleGoBack}
          accessible={true}
          accessibilityLabel={t('common.back')}
        >
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{t('braille.alphabet.title')}</Text>
          <Text style={styles.progressText}>
            {currentLetterIndex + 1} / {BRAILLE_ALPHABET.length}
          </Text>
        </View>

        <View style={styles.headerRightButtons}>
          <TouchableOpacity
            style={styles.navCircle}
            onPress={goToPreviousLetter}
            accessible={true}
            accessibilityLabel={t('braille.alphabet.previousLetter')}
          >
            <Text style={styles.navIcon}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navCircle}
            onPress={goToNextLetter}
            accessible={true}
            accessibilityLabel={t('braille.alphabet.nextLetter')}
          >
            <Text style={styles.navIcon}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.hintButton}
            onPress={showHint}
            accessible={true}
            accessibilityLabel={t('common.hint')}
          >
            <Text style={styles.hintIcon}>🔁</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Current Letter Display - Dokunulabilir */}
      <TouchableOpacity
        style={styles.letterSection}
        onPress={handleHelpTap}
        activeOpacity={0.8}
      >
        <Text style={styles.currentLetter}>{currentLetter.letter}</Text>
        <Text style={styles.letterDescription}>
          {currentLetter.description}
        </Text>
        <Text style={styles.scoreText}>{t('common.score')}: {score}</Text>
      </TouchableOpacity>

      {/* Braille Grid (2x3) */}
      <View style={styles.brailleContainer}>
        <TouchableOpacity onPress={handleHelpTap} activeOpacity={0.8}>
          <Text style={styles.gridTitle}>Touch Braille Dots</Text>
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
                  currentLetter.pattern[dotIndex] && isLearningMode && styles.brailleDotCorrect
                ]}
                onPress={() => handleDotPress(dotIndex)}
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
                  currentLetter.pattern[dotIndex] && isLearningMode && styles.brailleDotCorrect
                ]}
                onPress={() => handleDotPress(dotIndex)}
                accessible={true}
                accessibilityLabel={`${BRAILLE_POSITIONS[dotIndex].label}`}
              >
                <Text style={styles.dotNumber}>{dotIndex + 1}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Otomatik İlerleme - Buton Gerekmez */}
      <View style={styles.bottomSpace} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingText: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginTop: 100,
  },

  // Kompakt Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  backIcon: {
    fontSize: 28,
    color: Colors.textPrimary,
    fontWeight: '700',
    lineHeight: 28,
    textAlign: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  progressText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  hintButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  hintIcon: {
    fontSize: 20,
  },
  headerRightButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  navIcon: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 20,
  },

  // Kompakt Letter Section
  letterSection: {
    alignItems: 'center',
    paddingVertical: 15,
    backgroundColor: Colors.cardBackground,
    marginHorizontal: 20,
    borderRadius: 12,
    elevation: 2,
    marginBottom: 20,
  },
  currentLetter: {
    fontSize: 48,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 4,
  },
  letterDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
    paddingHorizontal: 15,
  },
  scoreText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.success,
  },

  // Büyük Braille Grid - Görme Engelliler İçin Optimize
  brailleContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  gridTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 20,
    textAlign: 'center',
  },
  brailleGrid: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 80, // Daha da geniş aralık (büyük butonlar için)
  },
  column: {
    alignItems: 'center',
    gap: 40, // Daha da geniş dikey aralık
  },
  brailleDot: {
    width: 140, // 120 → 140 (daha da büyük)
    height: 140, // 120 → 140 (daha da büyük)
    borderRadius: 70,
    backgroundColor: Colors.cardBackground,
    borderWidth: 5,
    borderColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  brailleDotSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
    elevation: 6, // Daha belirgin gölge
  },
  brailleDotCorrect: {
    borderColor: Colors.success,
    borderWidth: 5, // Daha kalın border
  },
  dotNumber: {
    fontSize: 36, // 32 → 36 (daha da büyük numara)
    fontWeight: '800',
    color: Colors.textSecondary,
  },

  // Bottom Spacing
  bottomSpace: {
    paddingBottom: 30,
  },
});
