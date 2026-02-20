import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import TTSService from '../services/TTSService';
import Colors from '../constants/Colors';
import { useLanguage } from '../contexts/LanguageContext';

const { width } = Dimensions.get('window');

type AuthScreenNavigationProp = StackNavigationProp<any, 'Auth'>;

interface Props {
  navigation: AuthScreenNavigationProp;
}

const AuthScreen: React.FC<Props> = ({ navigation }) => {
  const autoRedirectTimer = useRef<NodeJS.Timeout | null>(null);
  const { t, language } = useLanguage();

  useEffect(() => {
    // Hoş geldin duyurusu ve otomatik yönlendirme
    const startWelcomeFlow = async () => {
      // TTS dilini güncelle
      await TTSService.setLanguage(language);
      
      // Hoş geldin mesajı
      await TTSService.speak(t('auth.welcomeMessage'));

      // 15 saniye sonra (10 saniye + 5 saniye) otomatik yönlendirme
      autoRedirectTimer.current = setTimeout(async () => {
        await TTSService.speak(t('auth.guestSession'));
        setTimeout(() => {
          navigation.navigate('Welcome');
        }, 1500);
      }, 15000);
    };

    startWelcomeFlow();

    // Cleanup
    return () => {
      if (autoRedirectTimer.current) {
        clearTimeout(autoRedirectTimer.current);
      }
    };
  }, [navigation]);

  const handleLoginPress = () => {
    // Timer'ı iptal et
    if (autoRedirectTimer.current) {
      clearTimeout(autoRedirectTimer.current);
    }
    navigation.navigate('Login');
  };

  const handleRegisterPress = () => {
    // Timer'ı iptal et
    if (autoRedirectTimer.current) {
      clearTimeout(autoRedirectTimer.current);
    }
    navigation.navigate('Register');
  };

  const handleSkipPress = () => {
    // Timer'ı iptal et
    if (autoRedirectTimer.current) {
      clearTimeout(autoRedirectTimer.current);
    }
    navigation.navigate('Welcome');
  };

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Logo Section */}
        <View style={styles.logoSection}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>📚</Text>
          </View>
          <Text style={styles.appTitle}>{t('auth.appTitle')}</Text>
          <Text style={styles.appSubtitle}>{t('auth.appSubtitle')}</Text>
        </View>

        {/* Content Section */}
        <View style={styles.contentSection}>
          <Text style={styles.welcomeText}>{t('auth.welcome')}</Text>
          <Text style={styles.descriptionText}>
            {t('auth.description')}
          </Text>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={[styles.button, styles.primaryButton]}
              onPress={handleLoginPress}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>{t('auth.login')}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.button, styles.secondaryButton]}
              onPress={handleRegisterPress}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryButtonText}>{t('auth.register')}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.skipButton}
              onPress={handleSkipPress}
              activeOpacity={0.7}
            >
              <Text style={styles.skipButtonText}>{t('auth.guest')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {t('auth.footer')}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 60,
    paddingBottom: 40,
  },

  // Logo Section
  logoSection: {
    alignItems: 'center',
    marginBottom: 50,
    paddingTop: 20,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  logoText: {
    fontSize: 32,
  },
  appTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  appSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },

  // Content Section
  contentSection: {
    flex: 1,
    justifyContent: 'center',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  descriptionText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
    paddingHorizontal: 10,
  },

  // Buttons
  buttonContainer: {
    gap: 16,
  },
  button: {
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryButton: {
    backgroundColor: '#fff',
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primary,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#fff',
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  skipButton: {
    marginTop: 20,
    paddingVertical: 12,
  },
  skipButtonText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingTop: 20,
  },
  footerText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default AuthScreen;
