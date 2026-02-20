import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Animated,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import Colors from '../constants/Colors';
import ApiService from '../services/ApiService';

const { width, height } = Dimensions.get('window');

const SplashScreen: React.FC = () => {
  const navigation = useNavigation();

  // Animasyon değerleri
  const logoScale = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const sloganOpacity = useRef(new Animated.Value(0)).current;
  const loadingOpacity = useRef(new Animated.Value(0)).current;
  const loadingWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    startAnimations();
  }, []);

  const startAnimations = () => {
    // Logo animasyonu
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Başlık animasyonu (500ms gecikme)
    setTimeout(() => {
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }, 500);

    // Slogan animasyonu (1000ms gecikme)
    setTimeout(() => {
      Animated.timing(sloganOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }, 1000);

    // Yükleme animasyonu (1500ms gecikme)
    setTimeout(() => {
      Animated.timing(loadingOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();

      // Yükleme çubuğu animasyonu
      Animated.timing(loadingWidth, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: false,
      }).start();
    }, 1500);

    // Animasyonlar bittikten sonra dil kontrolü yap
    setTimeout(async () => {
      try {
        const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
        const savedLanguage = await AsyncStorage.getItem('app_language');

        // Eğer dil seçilmemişse LanguageSelection'a yönlendir
        if (!savedLanguage) {
          // @ts-ignore
          navigation.replace('LanguageSelection' as never);
          return;
        }

        // Dil seçilmişse normal akışa devam et
        const isLoggedIn = await ApiService.isLoggedIn();
        if (isLoggedIn) {
          // @ts-ignore
          navigation.replace('Welcome' as never);
        } else {
          // @ts-ignore
          navigation.replace('Auth' as never);
        }
      } catch (error) {
        console.log('Navigation error:', error);
        // Hata durumunda LanguageSelection'a yönlendir
        // @ts-ignore
        navigation.replace('LanguageSelection' as never);
      }
    }, 3500);
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.content}>
          {/* Logo */}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                transform: [{ scale: logoScale }],
                opacity: logoOpacity,
              },
            ]}
          >
            <View style={styles.logoCircle}>
              <View style={styles.logoInner}>
                {/* EduVision İkonu - Kitap + Braille */}
                <View style={styles.bookIcon}>
                  <View style={styles.bookPage} />
                  <View style={styles.bookSpine} />
                </View>

                {/* Braille Noktaları - Güzel düzenlenmiş */}
                <View style={styles.brailleGrid}>
                  {/* Sol sütun */}
                  <View style={styles.brailleColumn}>
                    <View style={[styles.brailleDot, styles.activeDot]} />
                    <View style={[styles.brailleDot, styles.activeDot]} />
                    <View style={styles.brailleDot} />
                  </View>
                  {/* Sağ sütun */}
                  <View style={styles.brailleColumn}>
                    <View style={styles.brailleDot} />
                    <View style={[styles.brailleDot, styles.activeDot]} />
                    <View style={styles.brailleDot} />
                  </View>
                </View>

                {/* Göz İkonu - Vision */}
                <View style={styles.eyeIcon}>
                  <View style={styles.eyeOuter} />
                  <View style={styles.eyeInner} />
                </View>
              </View>
            </View>
          </Animated.View>

          {/* App Name */}
          <Animated.View style={{ opacity: titleOpacity }}>
            <Text style={styles.appName}>EduVisionAI</Text>
          </Animated.View>

          {/* Slogan */}
          <Animated.View style={{ opacity: sloganOpacity }}>
            <Text style={styles.slogan}>Equality in Education</Text>
            <Text style={styles.subSlogan}>Alphabet Education for Visually and Hearing Impaired</Text>
          </Animated.View>

          {/* Loading Area */}
          <Animated.View style={[styles.loadingContainer, { opacity: loadingOpacity }]}>
            <Text style={styles.loadingText}>Loading...</Text>
            <View style={styles.progressBarContainer}>
              <Animated.View
                style={[
                  styles.progressBar,
                  {
                    width: loadingWidth.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
          </Animated.View>

          {/* Alt Bilgi */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Powered by SiMİT Ops</Text>
            <Text style={styles.versionText}>v1.0.0</Text>
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },

  // Logo Stilleri
  logoContainer: {
    marginBottom: 40,
  },
  logoCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  logoInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  // Kitap İkonu
  bookIcon: {
    position: 'absolute',
    top: 15,
    left: 25,
    width: 20,
    height: 16,
  },
  bookPage: {
    width: 16,
    height: 14,
    backgroundColor: '#fff',
    borderRadius: 2,
    opacity: 0.9,
  },
  bookSpine: {
    position: 'absolute',
    left: -2,
    top: 1,
    width: 3,
    height: 12,
    backgroundColor: '#fff',
    borderRadius: 1,
    opacity: 0.7,
  },

  // Braille Grid
  brailleGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  brailleColumn: {
    alignItems: 'center',
    gap: 6,
  },
  brailleDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  activeDot: {
    backgroundColor: '#fff',
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 6,
  },

  // Göz İkonu
  eyeIcon: {
    position: 'absolute',
    bottom: 15,
    right: 25,
    width: 24,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeOuter: {
    width: 24,
    height: 16,
    borderRadius: 12,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
  },
  eyeInner: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    opacity: 0.9,
  },

  // Metin Stilleri
  appName: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  slogan: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
    opacity: 0.9,
  },
  subSlogan: {
    fontSize: 14,
    fontWeight: '400',
    color: '#fff',
    textAlign: 'center',
    opacity: 0.8,
    lineHeight: 20,
    marginBottom: 60,
  },

  // Yükleme Stilleri
  loadingContainer: {
    width: '100%',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#fff',
    marginBottom: 16,
    opacity: 0.9,
  },
  progressBarContainer: {
    width: '80%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 2,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },

  // Alt Bilgi
  footer: {
    position: 'absolute',
    bottom: 40,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  versionText: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.5)',
  },
});

export default SplashScreen;
