import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useLanguage } from '../contexts/LanguageContext';
import TTSService from '../services/TTSService';
import { Logo } from '../components/Logo';
import Colors from '../constants/Colors';

const { width, height } = Dimensions.get('window');

export const LanguageSelectionScreen: React.FC = () => {
  const navigation = useNavigation();
  const { setLanguage, language, t } = useLanguage();
  
  // Animasyon değerleri
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    // Animasyonları başlat
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Welcome message in selected language (default English)
    setTimeout(async () => {
      // Default to English for welcome message
      const currentLang = language || 'en';
      await TTSService.setLanguage(currentLang as 'en' | 'tr');
      
      const welcomeText = currentLang === 'tr' 
        ? 'Lütfen tercih ettiğiniz dili seçin. İngilizce veya Türkçe seçebilirsiniz.'
        : 'Please select your preferred language. You can choose English or Turkish.';
      await TTSService.speak(welcomeText, { language: currentLang === 'tr' ? 'tr-TR' : 'en-US' });
    }, 1000);
  }, []);

  const handleLanguageSelect = async (lang: 'en' | 'tr') => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Set language
    await setLanguage(lang);
    
    // Update TTS language immediately
    const langCode = lang === 'tr' ? 'tr-TR' : 'en-US';
    const confirmText = lang === 'tr' 
      ? 'Türkçe seçildi. Devam ediliyor.'
      : 'English selected. Continuing.';
    
    await TTSService.speak(confirmText, { language: langCode });
    
    // Navigate to Auth screen after a short delay
    setTimeout(() => {
      // @ts-ignore
      navigation.replace('Auth' as never);
    }, 2000);
  };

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
                transform: [
                  { translateY: slideAnim },
                  { scale: scaleAnim }
                ]
              }
            ]}
          >
            {/* Logo Header */}
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Logo size={100} />
              </View>
              
              <Text style={styles.title}>
                {language === 'tr' ? 'Dil Seçin' : 'Select Language'}
              </Text>
              <Text style={styles.subtitle}>
                {language === 'tr' ? 'Tercih ettiğiniz dili seçin' : 'Choose your preferred language'}
              </Text>
            </View>

            {/* Language Options */}
            <View style={styles.optionsContainer}>
              {/* English Option */}
              <TouchableOpacity
                style={[
                  styles.optionCard,
                  language === 'en' && styles.selectedCard
                ]}
                onPress={() => handleLanguageSelect('en')}
                accessible={true}
                accessibilityLabel="Select English"
                accessibilityRole="button"
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.iconContainer, styles.englishIcon]}>
                    <Text style={styles.cardIcon}>🇬🇧</Text>
                  </View>
                </View>
                
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>
                    {language === 'tr' ? 'İngilizce' : 'English'}
                  </Text>
                  <Text style={styles.cardDescription}>English</Text>
                </View>
                
                <View style={styles.cardFooter}>
                  <View style={styles.modernButton}>
                    <Text style={styles.buttonText}>
                      {language === 'tr' ? 'Başla' : 'Start'}
                    </Text>
                    <View style={styles.buttonIcon}>
                      <Text style={styles.buttonArrow}>→</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Turkish Option */}
              <TouchableOpacity
                style={[
                  styles.optionCard,
                  language === 'tr' && styles.selectedCard
                ]}
                onPress={() => handleLanguageSelect('tr')}
                accessible={true}
                accessibilityLabel="Select Turkish"
                accessibilityRole="button"
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.iconContainer, styles.turkishIcon]}>
                    <Text style={styles.cardIcon}>🇹🇷</Text>
                  </View>
                </View>
                
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>
                    {language === 'tr' ? 'Türkçe' : 'Turkish'}
                  </Text>
                  <Text style={styles.cardDescription}>Türkçe</Text>
                </View>
                
                <View style={styles.cardFooter}>
                  <View style={styles.modernButton}>
                    <Text style={styles.buttonText}>
                      {language === 'tr' ? 'Başla' : 'Start'}
                    </Text>
                    <View style={styles.buttonIcon}>
                      <Text style={styles.buttonArrow}>→</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              {/* Empty footer for clean look */}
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
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 10,
    backgroundColor: 'transparent',
  },
  
  // Header
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoContainer: {
    marginBottom: 16,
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
  subtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    fontWeight: '500',
  },

  // Options
  optionsContainer: {
    gap: 16,
    marginBottom: 0,
  },
  optionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedCard: {
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  
  // Card Layout
  cardHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  englishIcon: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  turkishIcon: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  cardIcon: {
    fontSize: 40,
  },
  
  // Card Content
  cardContent: {
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  cardDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
    fontWeight: '400',
  },
  
  // Card Footer
  cardFooter: {
    alignItems: 'center',
    marginTop: 8,
  },
  
  // Modern Button
  modernButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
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

  // Footer
  footer: {
    paddingBottom: 40,
  },
});

