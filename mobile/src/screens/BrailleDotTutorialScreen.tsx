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
import Colors from '../constants/Colors';
import { BRAILLE_POSITIONS } from '../constants/BrailleData';

const BrailleDotTutorialScreen: React.FC = () => {
  const [currentDotIndex, setCurrentDotIndex] = useState(0);
  const [isWaitingForTouch, setIsWaitingForTouch] = useState(false);
  const [completedDots, setCompletedDots] = useState<boolean[]>(Array(6).fill(false));
  const [lastActivityTime, setLastActivityTime] = useState(Date.now());
  const navigation = useNavigation();

  const currentDot = BRAILLE_POSITIONS[currentDotIndex];

  useEffect(() => {
    // Ekrana girildiğinde ilk noktayı tanıt
    TTSService.stop();
    setTimeout(() => {
      introduceCurrentDot();
      setLastActivityTime(Date.now());
    }, 300);
  }, []);

  // Geri jesti/donanım geri tuşu dahil ekrandan ayrılırken TTS duyurusu yap
  useEffect(() => {
    // @ts-ignore
    const unsubscribe = navigation.addListener('beforeRemove', () => {
      TTSService.speak('Returning to home page.');
    });
    return unsubscribe;
  }, [navigation]);

  // 15 saniye otomatik hatırlatma sistemi
  useEffect(() => {
    const checkInactivity = () => {
      const now = Date.now();
      const timeSinceLastActivity = now - lastActivityTime;

      if (timeSinceLastActivity >= 15000 && isWaitingForTouch) {

        const locationHints = {
          0: 'Top left of the screen',
          1: 'Middle left of the screen',
          2: 'Bottom left of the screen',
          3: 'Top right of the screen',
          4: 'Middle right of the screen',
          5: 'Bottom right of the screen'
        };

        const locationHint = locationHints[currentDotIndex as keyof typeof locationHints];
        TTSService.speakQuick(`Reminder: ${currentDot.label}. ${locationHint}. Please touch this dot.`);
        setLastActivityTime(Date.now());
      }
    };

    const timeoutId = setTimeout(checkInactivity, 15000);
    return () => clearTimeout(timeoutId);
  }, [lastActivityTime, currentDot, isWaitingForTouch]);

  const introduceCurrentDot = async () => {
    if (!currentDot) return;

    // Ses senkronizasyon sorunu için önce mevcut sesleri durdur
    TTSService.stop();
    await new Promise(resolve => setTimeout(resolve, 200));

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    const positionDescriptions = {
      0: 'Top left dot. First dot.',
      1: 'Middle left dot. Second dot.',
      2: 'Bottom left dot. Third dot.',
      3: 'Top right dot. Fourth dot.',
      4: 'Middle right dot. Fifth dot.',
      5: 'Bottom right dot. Sixth dot.'
    };

    const description = positionDescriptions[currentDotIndex as keyof typeof positionDescriptions];
    await TTSService.speakQuick(`${description} Please touch this dot.`);

    setIsWaitingForTouch(true);
    setLastActivityTime(Date.now());
  };

  const handleDotPress = async (dotIndex: number) => {
    if (!isWaitingForTouch) return;

    setLastActivityTime(Date.now());

    if (dotIndex === currentDotIndex) {
      // Correct dot - heavy impact + success notification
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await TTSService.speakQuick('Correct! Very good!');

      // Bu noktayı tamamlandı olarak işaretle
      const newCompleted = [...completedDots];
      newCompleted[dotIndex] = true;
      setCompletedDots(newCompleted);

      setIsWaitingForTouch(false);

      // 1.5 saniye sonra bir sonraki noktaya geç
      setTimeout(() => {
        moveToNextDot();
      }, 1500);
    } else {
      // Wrong dot - NO vibration, just voice
      TTSService.speakQuick('No, that is not the dot. Please touch the correct dot.');
    }
  };

  const moveToNextDot = () => {
    if (currentDotIndex < 5) {
      const nextIndex = currentDotIndex + 1;

      // Ses senkronizasyonu için önce sesi durdur
      TTSService.stop();

      // State'i güncelle
      setCurrentDotIndex(nextIndex);

      // Yeni nokta bilgilerini direkt kullan (state güncellemesini beklemeden)
      setTimeout(() => {
        introduceNextDot(nextIndex);
      }, 1000);
    } else {
      finishTutorial();
    }
  };

  const introduceNextDot = async (dotIndex: number) => {
    const nextDot = BRAILLE_POSITIONS[dotIndex];
    if (!nextDot) return;

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    const positionDescriptions = {
      0: 'Top left dot. First dot.',
      1: 'Middle left dot. Second dot.',
      2: 'Bottom left dot. Third dot.',
      3: 'Top right dot. Fourth dot.',
      4: 'Middle right dot. Fifth dot.',
      5: 'Bottom right dot. Sixth dot.'
    };

    const description = positionDescriptions[dotIndex as keyof typeof positionDescriptions];
    await TTSService.speakQuick(`${description} Please touch this dot.`);

    setIsWaitingForTouch(true);
    setLastActivityTime(Date.now());
  };

  const finishTutorial = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    TTSService.speakQuick('Congratulations! You have learned all dots. You are now ready to learn the Braille alphabet!');

    setTimeout(() => {
      // @ts-ignore
      navigation.navigate('BrailleHome' as never);
    }, 3000);
  };

  const handleGoBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.goBack();
  };

  const repeatCurrentDot = async () => {
    if (currentDot) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      introduceCurrentDot();
    }
  };

  const handleSkip = () => {
    // @ts-ignore
    navigation.navigate('BrailleHome' as never);
  };

  if (!currentDot) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Loading dots...</Text>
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
          accessibilityLabel="Go back"
        >
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Learn Dot Positions</Text>
          <Text style={styles.progressText}>
            {currentDotIndex + 1} / 6
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            style={[styles.repeatButton, { backgroundColor: Colors.error }]}
            onPress={handleSkip}
          >
            <Text style={{ fontSize: 12, fontWeight: 'bold', color: 'white' }}>Skip</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.repeatButton}
            onPress={repeatCurrentDot}
            accessible={true}
            accessibilityLabel="Listen dot again"
          >
            <Text style={styles.repeatIcon}>🔁</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Current Dot Display */}
      <View style={styles.dotSection}>
        <Text style={styles.currentDotNumber}>{currentDotIndex + 1}</Text>
        <Text style={styles.currentDotLabel}>{currentDot.label}</Text>
        <Text style={styles.instructionText}>
          {isWaitingForTouch ? 'Please touch this dot' : 'Introducing dot...'}
        </Text>
      </View>

      {/* Braille Grid (2x3) - Same dimensions */}
      <View style={styles.brailleContainer}>
        <Text style={styles.gridTitle}>Touch Braille Dots</Text>

        <View style={styles.brailleGrid}>
          {/* Sol sütun (1,2,3) */}
          <View style={styles.column}>
            {[0, 1, 2].map((dotIndex) => (
              <TouchableOpacity
                key={dotIndex}
                style={styles.brailleDot}
                onPress={() => handleDotPress(dotIndex)}
                accessible={true}
                accessibilityLabel={`${BRAILLE_POSITIONS[dotIndex].label}`}
              >
                <View
                  style={[
                    styles.brailleDotInner,
                    completedDots[dotIndex] && styles.brailleDotCompletedInner,
                    currentDotIndex === dotIndex && !isWaitingForTouch && styles.brailleDotRingHighlighted,
                    currentDotIndex === dotIndex && isWaitingForTouch && styles.brailleDotRingActive,
                  ]}
                >
                  <Text style={styles.dotNumber}>{dotIndex + 1}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Sağ sütun (4,5,6) */}
          <View style={styles.column}>
            {[3, 4, 5].map((dotIndex) => (
              <TouchableOpacity
                key={dotIndex}
                style={styles.brailleDot}
                onPress={() => handleDotPress(dotIndex)}
                accessible={true}
                accessibilityLabel={`${BRAILLE_POSITIONS[dotIndex].label}`}
              >
                <View
                  style={[
                    styles.brailleDotInner,
                    completedDots[dotIndex] && styles.brailleDotCompletedInner,
                    currentDotIndex === dotIndex && !isWaitingForTouch && styles.brailleDotRingHighlighted,
                    currentDotIndex === dotIndex && isWaitingForTouch && styles.brailleDotRingActive,
                  ]}
                >
                  <Text style={styles.dotNumber}>{dotIndex + 1}</Text>
                </View>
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

  // Header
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
  repeatButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  repeatIcon: {
    fontSize: 20,
  },

  // Current Dot Display
  dotSection: {
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: Colors.cardBackground,
    marginHorizontal: 20,
    borderRadius: 12,
    elevation: 2,
    marginBottom: 20,
  },
  currentDotNumber: {
    fontSize: 48,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 4,
  },
  currentDotLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // Braille Grid - Aynı boyutlarda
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
    gap: 80,
  },
  column: {
    alignItems: 'center',
    gap: 40,
  },
  brailleDot: {
    width: 140,
    height: 140,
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
    overflow: 'hidden',
  },
  brailleDotInner: {
    width: 130,
    height: 130,
    borderRadius: 65,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardBackground,
  },
  brailleDotCompletedInner: {
    backgroundColor: Colors.success,
  },
  brailleDotRingActive: {
    borderWidth: 8,
    borderColor: Colors.primary,
    borderRadius: 65,
    backgroundColor: Colors.cardBackground,
  },
  brailleDotRingHighlighted: {
    borderWidth: 6,
    borderColor: Colors.warning,
    borderRadius: 65,
    backgroundColor: Colors.cardBackground,
  },
  dotNumber: {
    fontSize: 36,
    fontWeight: '800',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 40, // Line height'ı biraz artır
    includeFontPadding: false, // Android için font padding'i kaldır
    textAlignVertical: 'center', // Android için dikey hizalama
  },


  bottomSpace: {
    paddingBottom: 30,
  },
});

export default BrailleDotTutorialScreen;
