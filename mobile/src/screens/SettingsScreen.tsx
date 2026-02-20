import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import TTSService from '../services/TTSService';
import ApiService from '../services/ApiService';
import Colors from '../constants/Colors';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SPEECH_SPEED_KEY = 'speech_speed';

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const [speechSpeed, setSpeechSpeed] = useState(0.5); // Varsayılan hız
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings();
    const welcomeMessage = async () => {
      await TTSService.speak('Welcome to the settings page. Here you can adjust the speech speed.');
    };
    welcomeMessage();
  }, []);

  const loadSettings = async () => {
    try {
      // Önce kullanıcı giriş yapmış mı kontrol et
      const isLoggedIn = await ApiService.isLoggedIn();

      if (isLoggedIn) {
        // Kullanıcı giriş yapmışsa DB'den ses hızını al
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          const profile = await ApiService.getProfile(userId);
          if (profile && profile.speech_rate) {
            setSpeechSpeed(profile.speech_rate);
            TTSService.setSpeechRate(profile.speech_rate);
          }
        }
      } else {
        // Kullanıcı giriş yapmamışsa local storage'dan al
        const savedSpeed = await AsyncStorage.getItem(SPEECH_SPEED_KEY);
        if (savedSpeed) {
          const speed = parseFloat(savedSpeed);
          setSpeechSpeed(speed);
          TTSService.setSpeechRate(speed);
        }
      }
    } catch (error) {
      console.log('Error loading settings:', error);
      // Hata durumunda varsayılan hızı kullan
      setSpeechSpeed(0.5);
      TTSService.setSpeechRate(0.5);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await TTSService.speakQuick('Returning to profile page.');
    // @ts-ignore
    navigation.goBack();
  };

  const handleSpeedChange = async (newSpeed: number) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSpeechSpeed(newSpeed);

    try {
      // Önce kullanıcı giriş yapmış mı kontrol et
      const isLoggedIn = await ApiService.isLoggedIn();

      if (isLoggedIn) {
        // Kullanıcı giriş yapmışsa DB'ye kaydet
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          await ApiService.updateSpeechRate(userId, newSpeed);
        }
      } else {
        // Kullanıcı giriş yapmamışsa local storage'a kaydet
        await AsyncStorage.setItem(SPEECH_SPEED_KEY, newSpeed.toString());
      }

      // TTS hızını güncelle
      TTSService.setSpeechRate(newSpeed);

      // Test sesi çal
      await TTSService.speak(`Speech speed set to ${newSpeed === 0.25 ? 'very slow' : newSpeed === 0.5 ? 'slow' : newSpeed === 0.75 ? 'normal' : newSpeed === 1.0 ? 'fast' : 'very fast'}.`);
    } catch (error) {
      console.log('Error saving speech speed:', error);
      // Hata durumunda da TTS hızını güncelle
      TTSService.setSpeechRate(newSpeed);
    }
  };

  const getSpeedLabel = (speed: number) => {
    switch (speed) {
      case 0.25: return 'Very Slow';
      case 0.5: return 'Slow';
      case 0.75: return 'Normal';
      case 1.0: return 'Fast';
      case 1.25: return 'Very Fast';
      default: return 'Normal';
    }
  };

  const getSpeedDescription = (speed: number) => {
    switch (speed) {
      case 0.25: return 'To listen to every word in detail';
      case 0.5: return 'To follow comfortably';
      case 0.75: return 'For balanced learning';
      case 1.0: return 'For fast progress';
      case 1.25: return 'For very fast listening';
      default: return 'For balanced learning';
    }
  };

  if (isLoading) {
    return (
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <SafeAreaView style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading Settings...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="light-content" />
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
              accessibilityLabel="Go back"
            >
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Settings</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Settings Section */}
          <View style={styles.settingsSection}>
            <View style={styles.settingCard}>
              <View style={styles.settingHeader}>
                <Text style={styles.settingIcon}>🔊</Text>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingTitle}>Speech Speed</Text>
                  <Text style={styles.settingDescription}>
                    Adjust the speed of all speech in the app
                  </Text>
                </View>
              </View>

              {/* Current Speed Display */}
              <View style={styles.currentSpeedContainer}>
                <Text style={styles.currentSpeedLabel}>Current Speed:</Text>
                <Text style={styles.currentSpeedValue}>{getSpeedLabel(speechSpeed)}</Text>
                <Text style={styles.currentSpeedDescription}>
                  {getSpeedDescription(speechSpeed)}
                </Text>
              </View>

              {/* Speed Options */}
              <View style={styles.speedOptions}>
                {[
                  { speed: 0.25, label: 'Very Slow', icon: '🐌' },
                  { speed: 0.5, label: 'Slow', icon: '🚶' },
                  { speed: 0.75, label: 'Normal', icon: '🚶‍♂️' },
                  { speed: 1.0, label: 'Fast', icon: '🏃' },
                  { speed: 1.25, label: 'Very Fast', icon: '🏃‍♂️' },
                ].map((option) => (
                  <TouchableOpacity
                    key={option.speed}
                    style={[
                      styles.speedOption,
                      speechSpeed === option.speed && styles.speedOptionSelected
                    ]}
                    onPress={() => handleSpeedChange(option.speed)}
                    accessible={true}
                    accessibilityLabel={`Select ${option.label} speed`}
                  >
                    <Text style={styles.speedOptionIcon}>{option.icon}</Text>
                    <Text style={[
                      styles.speedOptionLabel,
                      speechSpeed === option.speed && styles.speedOptionLabelSelected
                    ]}>
                      {option.label}
                    </Text>
                    {speechSpeed === option.speed && (
                      <Text style={styles.selectedIndicator}>✓</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Test Section */}
            <View style={styles.testCard}>
              <Text style={styles.testTitle}>Audio Test</Text>
              <Text style={styles.testDescription}>
                Press the button below to test your current settings
              </Text>
              <TouchableOpacity
                style={styles.testButton}
                onPress={async () => {
                  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  await TTSService.speak(
                    'This is a test sound. You are hearing your current speech speed setting. ' +
                    'If the speed is not suitable, try one of the options above.'
                  );
                }}
                accessible={true}
                accessibilityLabel="Play audio test"
              >
                <Text style={styles.testButtonIcon}>🔊</Text>
                <Text style={styles.testButtonText}>Play Audio Test</Text>
              </TouchableOpacity>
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
    flexGrow: 1,
    paddingBottom: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  backIcon: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '700',
    lineHeight: 40,
    textAlign: 'center',
    includeFontPadding: false,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  placeholder: {
    width: 50,
  },

  // Settings Section
  settingsSection: {
    paddingHorizontal: 24,
  },
  settingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  settingIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
  },

  // Current Speed
  currentSpeedContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  currentSpeedLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  currentSpeedValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  currentSpeedDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },

  // Speed Options
  speedOptions: {
    gap: 12,
  },
  speedOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  speedOptionSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderColor: '#fff',
  },
  speedOptionIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  speedOptionLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  speedOptionLabelSelected: {
    color: '#fff',
    fontWeight: '700',
  },
  selectedIndicator: {
    fontSize: 18,
    color: '#4CAF50',
    fontWeight: '700',
  },

  // Test Section
  testCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  testTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  testDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  testButtonIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  testButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
  },
});

export default SettingsScreen;
