import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  Animated,
  Easing,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import TTSService from '../services/TTSService';
import { Logo } from '../components/Logo';
import Colors from '../constants/Colors';
import { useNavigation } from '@react-navigation/native';
import ApiService from '../services/ApiService';
import { useLanguage } from '../contexts/LanguageContext';

const { width, height } = Dimensions.get('window');

export const WelcomeScreen: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const navigation = useNavigation();
  const { t, language } = useLanguage();

  // Animasyon değerleri
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const logoRotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animasyonları başlat
    const startAnimations = () => {
      // Logo rotasyon animasyonu (sürekli)
      const rotateLoop = () => {
        logoRotateAnim.setValue(0);
        Animated.timing(logoRotateAnim, {
          toValue: 1,
          duration: 3000,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start(() => rotateLoop());
      };

      // Ana animasyon sırası
      Animated.parallel([
        // Fade in
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        // Scale up
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.back(1.2),
          useNativeDriver: true,
        }),
        // Slide up
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();

      rotateLoop();
    };

    // Ekran yüklendiğinde hoş geldin mesajı ve animasyonlar
    const welcomeMessage = async () => {
      setIsLoading(false);
      startAnimations();

      // TTS dilini güncelle
      await TTSService.setLanguage(language);

      // 1.5 saniye bekle, sonra konuş
      setTimeout(async () => {
        await TTSService.speakWelcome();

        // 3 saniye sonra seçenekleri açıkla
        setTimeout(async () => {
          await TTSService.speak(t('welcome.optionsMessage'));
        }, 14000);
      }, 1500);
    };

    welcomeMessage();
  }, []);

  const handleHearingImpairment = async () => {
    // Güçlü titreşim + buton animasyonu
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    // Buton press animasyonu
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    // Sesli geri bildirim (işitme engelliler de bazıları duyabilir)
    await TTSService.speak(t('welcome.hearingSelected'));

    // Arka planda imzalı URL ön ısıtma (alfabe ve sayılar için ilk 3-5 içerik)
    ApiService.prewarmSignedUrls([
      'letters/A.mp4', 'letters/B.mp4', 'letters/C.mp4', 'letters/D.mp4',
      'numbers/0.mp4', 'numbers/1.mp4', 'numbers/2.mp4'
    ], 1800);

    // 2 saniye sonra yönlendir
    setTimeout(() => {
      // İşitme engelliler ana sayfasına git
      // @ts-ignore
      navigation.navigate('HearingHome' as never);
    }, 2000);
  };

  const handleVisualImpairment = async () => {
    // Güçlü titreşim + buton animasyonu
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    // Buton press animasyonu
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    // Sesli geri bildirim
    await TTSService.speak(t('welcome.visualSelected'));

    // 2 saniye sonra yönlendir
    setTimeout(() => {
      // @ts-ignore
      navigation.navigate('BrailleDotTutorial' as never);
    }, 2000);
  };


  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Text style={styles.loadingText}>{t('common.loading')}</Text>
      </SafeAreaView>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <SafeAreaView style={styles.container}>
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }
            ]}
          >

            {/* Logo Header */}
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Logo size={100} />
              </View>

              <Text style={styles.title}>{t('welcome.title')}</Text>
              <Text style={styles.motto}>
                {t('welcome.motto')}
              </Text>
              <Text style={styles.description}>
                {t('welcome.description')}
              </Text>
            </View>

            {/* Simple Selection Options */}
            <View style={styles.optionsContainer}>

              {/* İşitme Engelli Seçeneği */}
              <TouchableOpacity
                style={styles.optionCard}
                onPress={handleHearingImpairment}
                accessible={true}
                accessibilityLabel="Sign language teaching for hearing impaired"
                accessibilityRole="button"
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.iconContainer, styles.hearingIcon]}>
                    <Text style={styles.cardIcon}>👂</Text>
                  </View>
                </View>

                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{t('welcome.hearingImpaired')}</Text>
                  <Text style={styles.cardDescription}>
                    {t('welcome.hearingDescription')}
                  </Text>
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.modernButton}>
                    <Text style={styles.buttonText}>{t('common.start')}</Text>
                    <View style={styles.buttonIcon}>
                      <Text style={styles.buttonArrow}>→</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Görme Engelli Seçeneği */}
              <TouchableOpacity
                style={styles.optionCard}
                onPress={handleVisualImpairment}
                accessible={true}
                accessibilityLabel="Braille alphabet teaching for visually impaired"
                accessibilityRole="button"
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.iconContainer, styles.visualIcon]}>
                    <Text style={styles.cardIcon}>👁️</Text>
                  </View>
                </View>

                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{t('welcome.visualImpaired')}</Text>
                  <Text style={styles.cardDescription}>
                    {t('welcome.visualDescription')}
                  </Text>
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.modernButton}>
                    <Text style={styles.buttonText}>{t('common.start')}</Text>
                    <View style={styles.buttonIcon}>
                      <Text style={styles.buttonArrow}>→</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>

            </View>

            {/* Clean Footer - No text */}
            <View style={styles.footer}>
              {/* Footer boş bırakıldı - daha temiz görünüm */}
            </View>

          </Animated.View>
        </SafeAreaView>
      </LinearGradient>
    </>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  // Clean Container with Light Colors
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 110, // Daha fazla üst boşluk
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
  },


  // Logo Header
  header: {
    alignItems: 'center',
    marginBottom: 40, // Geri artırıldı
    flex: 1.2, // Daha fazla alan kaplasın
    justifyContent: 'center',
  },
  logoContainer: {
    marginBottom: 20, // Biraz küçültüldü
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  motto: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    fontWeight: '500',
    marginBottom: 20,
    fontStyle: 'italic',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  description: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 40,
  },

  // Simple Options
  optionsContainer: {
    gap: 20,
    marginBottom: 20,
  },
  optionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    borderWidth: 0,
  },

  // Card Layout
  cardHeader: {
    alignItems: 'center',
    marginBottom: 12, // Küçültüldü
  },
  iconContainer: {
    width: 50, // Küçültüldü
    height: 50, // Küçültüldü
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  hearingIcon: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderWidth: 0,
  },
  visualIcon: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderWidth: 0,
  },
  cardIcon: {
    fontSize: 24, // Küçültüldü
  },

  // Card Content
  cardContent: {
    alignItems: 'center',
    marginBottom: 12, // Küçültüldü
  },
  cardTitle: {
    fontSize: 18, // Küçültüldü
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 6, // Küçültüldü
    textAlign: 'center',
  },
  cardDescription: {
    fontSize: 13, // Küçültüldü
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
    lineHeight: 18, // Küçültüldü
    fontWeight: '400',
  },

  // Card Footer
  cardFooter: {
    alignItems: 'center',
    marginTop: 4,
  },

  // Modern Button
  modernButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
    marginRight: 8,
  },
  buttonIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonArrow: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Clean Footer
  footer: {
    paddingBottom: 40, // Normal alt boşluk
  },
});
