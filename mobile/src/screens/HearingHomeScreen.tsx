import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Dimensions,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import Colors from '../constants/Colors';
import { useNavigation } from '@react-navigation/native';
import ApiService from '../services/ApiService';
import { useLanguage } from '../contexts/LanguageContext';

const { width } = Dimensions.get('window');

export const HearingHomeScreen: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [username, setUsername] = useState<string>('student');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [alphabetCount, setAlphabetCount] = useState<number>(0);
  const [numbersCount, setNumbersCount] = useState<number>(0);
  const [hearingAlphabetCount, setHearingAlphabetCount] = useState<number>(0);
  const [hearingNumbersCount, setHearingNumbersCount] = useState<number>(0);
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [nextLevelScore, setNextLevelScore] = useState<number>(100);
  const [streak, setStreak] = useState<number>(0);
  const navigation = useNavigation();
  const { t, language } = useLanguage();

  useEffect(() => {
    const welcomeToHearing = async () => {
      // Kullanıcı adını yükle
      await loadUserProfile();

      setIsLoading(false);

      // İşitme engelliler için TTS yok, sadece haptic feedback
      setTimeout(async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }, 1000);
    };

    welcomeToHearing();
  }, []);

  // Ekran focus olduğunda puanları yenile
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadUserProfile();
    });

    return unsubscribe;
  }, [navigation]);

  const loadUserProfile = async () => {
    try {
      const isLoggedIn = await ApiService.isLoggedIn();
      if (isLoggedIn) {
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          const profile = await ApiService.getProfile(userId);
          setUsername(profile.username || t('hearing.home.student'));
          setProfileImage(profile.profile_image || null);

          // Kullanıcının çalışma sayılarını ve seviye bilgilerini yükle
          try {
            const scoreSummary = await ApiService.getUserScoreSummary(userId);
            setTotalScore(scoreSummary.total_score || 0); // scoreSummary'den total_score al
            setAlphabetCount(scoreSummary.alphabet_count || 0);
            setNumbersCount(scoreSummary.numbers_count || 0);
            setHearingAlphabetCount(scoreSummary.hearing_alphabet_count || 0);
            setHearingNumbersCount(scoreSummary.hearing_numbers_count || 0);
            setCurrentLevel(scoreSummary.current_level || 1);
            setNextLevelScore(scoreSummary.next_level_score || 100);
            setStreak(scoreSummary.current_streak || 0);
          } catch (error) {
            console.log('Çalışma sayıları yüklenirken hata:', error);
            // Hata durumunda profile'dan al
            setTotalScore(profile.total_score || 0);
          }
        }
      }
    } catch (error) {
      console.log('Profil yüklenirken hata:', error);
      // Hata durumunda varsayılan değer kalsın
    }
  };


  const handleProfilePress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const isLoggedIn = await ApiService.isLoggedIn();

      if (isLoggedIn) {
        setTimeout(() => {
          // @ts-ignore
          navigation.navigate('HearingProfile' as never);
        }, 800);
      } else {
        setTimeout(() => {
          // @ts-ignore
          navigation.navigate('Login' as never);
        }, 2000);
      }
    } catch (error) {
      console.log('Token kontrolü hatası:', error);
    }
  };

  const handleAlphabetPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // @ts-ignore
    navigation.navigate('HearingAlphabet' as never);
  };

  const handleNumbersPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // @ts-ignore
    navigation.navigate('HearingNumbers' as never);
  };

  const handleReviewPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // @ts-ignore
    navigation.navigate('HearingAlphabet' as never); // Şimdilik alfabe sayfasına yönlendir
  };

  const handleGesturesPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // @ts-ignore
    navigation.navigate('HearingAlphabet' as never); // Şimdilik alfabe sayfasına yönlendir
  };

  const handleImageLearningPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      // Kullanıcıya seçenek sun
      Alert.alert(
        `📸 ${t('hearing.home.selectImage')}`,
        t('hearing.home.selectMethod'),
        [
          {
            text: `📷 ${t('hearing.home.cameraOption')}`,
            onPress: () => requestCameraPermission(),
          },
          {
            text: `🖼️ ${t('hearing.home.galleryOption')}`,
            onPress: () => requestGalleryPermission(),
          },
          {
            text: `❌ ${t('hearing.home.cancel')}`,
            style: 'cancel',
          },
        ]
      );
    } catch (error) {
      console.error('Image learning error:', error);
      Alert.alert('❌ Error', 'An error occurred during image selection.');
    }
  };

  const requestCameraPermission = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          `📷 ${t('hearing.home.cameraPermissionRequired')}`,
          t('hearing.home.cameraPermissionMessage'),
          [
            {
              text: `⚙️ ${t('hearing.home.goToSettings')}`,
              onPress: () => {
                // Expo Go'da ayarlara yönlendirme
                Alert.alert('Info', 'Please enable camera permission in Expo Go settings.');
              },
            },
            {
              text: `🖼️ ${t('hearing.home.useGallery')}`,
              onPress: () => requestGalleryPermission(),
            },
            {
              text: `❌ ${t('hearing.home.cancel')}`,
              style: 'cancel',
            },
          ]
        );
        return;
      }
      await openCamera();
    } catch (error) {
      console.error('Camera permission error:', error);
      Alert.alert(`❌ ${t('hearing.home.error')}`, t('hearing.home.imageError'));
    }
  };

  const requestGalleryPermission = async () => {
    try {
      const galleryStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (galleryStatus.status !== 'granted') {
        Alert.alert(
          `🖼️ ${t('hearing.home.galleryPermissionRequired')}`,
          t('hearing.home.galleryPermissionMessage'),
          [
            {
              text: `⚙️ ${t('hearing.home.goToSettings')}`,
              onPress: () => {
                Alert.alert('Info', 'Please enable gallery permission in Expo Go settings.');
              },
            },
            {
              text: `📷 ${t('hearing.home.useCamera')}`,
              onPress: () => requestCameraPermission(),
            },
            {
              text: `❌ ${t('hearing.home.cancel')}`,
              style: 'cancel',
            },
          ]
        );
        return;
      }
      await openGallery();
    } catch (error) {
      console.error('Gallery permission error:', error);
      Alert.alert('❌ Error', 'An error occurred while requesting gallery permission.');
    }
  };

  const openCamera = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: false,
        exif: false,
      });

      if (!result.canceled && result.assets[0]) {
        await processImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert(`❌ ${t('hearing.home.cameraError')}`, t('hearing.home.cameraErrorMessage'));
    }
  };

  const openGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: false,
        exif: false,
      });

      if (!result.canceled && result.assets[0]) {
        await processImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Gallery error:', error);
      Alert.alert(`❌ ${t('hearing.home.galleryError')}`, t('hearing.home.galleryErrorMessage'));
    }
  };

  const processImage = async (imageUri: string) => {
    try {
      // Loading state'i göster
      setIsLoading(true);

      // ModelArts'e gönder
      const result = await ApiService.detectFromImage(imageUri);

      // Loading'i kapat
      setIsLoading(false);

      // Sonucu göster
      Alert.alert(
        `🎉 ${t('hearing.home.analysisComplete')}!`,
        `${t('hearing.home.detectedLetter')}: **${result.prediction}**\n\n${t('hearing.home.repeatQuestion')}`,
        [
          {
            text: `🔄 ${t('hearing.home.tryAgain')}`,
            onPress: () => handleImageLearningPress(),
          },
          {
            text: `📚 ${t('hearing.home.learnLetter')}`,
            onPress: () => {
              // @ts-ignore
              navigation.navigate('HearingAlphabet' as never);
            },
          },
          {
            text: `✅ ${t('hearing.home.ok')}`,
            style: 'default',
          },
        ]
      );
    } catch (error) {
      console.error('Image processing error:', error);
      setIsLoading(false);
      Alert.alert(
        `❌ ${t('hearing.home.analysisError')}`,
        t('hearing.home.analysisErrorMessage'),
        [
          {
            text: `🔄 ${t('hearing.home.tryAgain')}`,
            onPress: () => handleImageLearningPress(),
          },
          {
            text: `❌ ${t('hearing.home.cancel')}`,
            style: 'cancel',
          },
        ]
      );
    }
  };


  if (isLoading) {
    return (
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.loadingContainer}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <SafeAreaView style={styles.loadingSafeArea}>
          <View style={styles.loadingContent}>
            <Text style={styles.loadingIcon}>🤖</Text>
            <Text style={styles.loadingText}>{t('hearing.home.aiAnalyzing')}</Text>
            <Text style={styles.loadingSubtext}>{t('hearing.home.imageProcessing')}</Text>
            <View style={styles.loadingDots}>
              <Text style={styles.loadingDot}>●</Text>
              <Text style={styles.loadingDot}>●</Text>
              <Text style={styles.loadingDot}>●</Text>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              accessible={true}
              accessibilityLabel="Go back"
            >
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>

            <View style={styles.headerIcons}>
              {/* Streak Indicator */}
              <View style={styles.streakContainer}>
                <Text style={styles.streakIcon}>🔥</Text>
                <Text style={styles.streakText}>{streak} {t('hearing.home.streak')}</Text>
              </View>

              <TouchableOpacity
                style={styles.notificationButton}
                accessible={true}
                accessibilityLabel="Notifications"
              >
                <View style={styles.notificationContainer}>
                  <Text style={styles.bellEmoji}>🔔</Text>
                  <View style={styles.notificationBadge}>
                    <Text style={styles.badgeNumber}>3</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.profileContainer}
                onPress={handleProfilePress}
                accessible={true}
                accessibilityLabel="Profile"
              >
                {profileImage ? (
                  <Image
                    source={{ uri: profileImage }}
                    style={styles.profileImage}
                  />
                ) : (
                  <Image
                    source={require('../../assets/bear.png')}
                    style={styles.profileImage}
                  />
                )}
                <View style={styles.onlineIndicator} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.greetingSection}>
            <Text style={styles.greeting}>{t('hearing.home.hello')} {username},</Text>
            <View style={styles.statusRow}>
              <Text style={styles.statusText}>{t('hearing.home.thisWeek')} </Text>
              <Text style={styles.pendingCount}>3 {t('hearing.home.pendingLessons')}</Text>
              <Text style={styles.statusText}> {t('hearing.home.youHave')}</Text>
            </View>
          </View>
        </View>

        {/* Main Progress Card */}
        <View style={styles.mainProgressCard}>
          <LinearGradient
            colors={['#4A90E2', '#7B68EE']}
            style={styles.progressGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.progressContent}>
              <View style={styles.leftSection}>
                <View style={styles.pointsSection}>
                  <View style={styles.levelContainer}>
                    <Text style={styles.levelText}>{t('hearing.home.level')} {currentLevel}</Text>
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.min(100, (totalScore / nextLevelScore) * 100)}%`
                          }
                        ]}
                      />
                    </View>
                    <Text style={styles.progressText}>
                      {totalScore} / {nextLevelScore} {t('hearing.home.points')}
                    </Text>
                  </View>
                </View>

                <View style={styles.goalSection}>
                  <Text style={styles.goalText}>
                    {t('hearing.home.goalText')}
                  </Text>
                </View>

                <TouchableOpacity style={styles.takeTestButton}>
                  <Text style={styles.takeTestText}>{t('hearing.home.startTest')}</Text>
                </TouchableOpacity>

                {/* Stats Row - Test Button Altında */}
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statIcon}>👋</Text>
                    <Text style={styles.statNumber}>{hearingAlphabetCount}</Text>
                    <Text style={styles.statLabel}>{t('hearing.home.sign')}</Text>
                  </View>

                  <View style={styles.statItem}>
                    <Text style={styles.statIcon}>🔢</Text>
                    <Text style={styles.statNumber}>{hearingNumbersCount}</Text>
                    <Text style={styles.statLabel}>{t('hearing.home.number')}</Text>
                  </View>

                  <View style={styles.statItem}>
                    <Text style={styles.statIcon}>⭐</Text>
                    <Text style={styles.statNumber}>{currentLevel}</Text>
                    <Text style={styles.statLabel}>{t('hearing.home.levelLabel')}</Text>
                  </View>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Learning Options Section */}
        <View style={styles.subjectsSection}>
          <Text style={styles.subjectsTitle}>{t('hearing.home.learningOptions')}</Text>
          <View style={styles.subjectsGrid}>
            <TouchableOpacity
              style={styles.subjectCard}
              onPress={handleAlphabetPress}
              accessible={true}
              accessibilityLabel={t('hearing.home.alphabetCard')}
            >
              <LinearGradient
                colors={['#4A90E2', '#7B68EE']}
                style={styles.subjectGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.subjectCardIcon}>📝</Text>
                <Text style={styles.subjectCardText}>{t('hearing.home.alphabetCard')}</Text>
                <Text style={styles.subjectCardSubtext}>{t('hearing.home.alphabetSubtext')}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.subjectCard}
              onPress={handleNumbersPress}
              accessible={true}
              accessibilityLabel={t('hearing.home.numbersCard')}
            >
              <LinearGradient
                colors={['#FF6B6B', '#FF8E53']}
                style={styles.subjectGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.subjectCardIcon}>🔢</Text>
                <Text style={styles.subjectCardText}>{t('hearing.home.numbersCard')}</Text>
                <Text style={styles.subjectCardSubtext}>{t('hearing.home.numbersSubtext')}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.subjectCard}
              onPress={handleReviewPress}
              accessible={true}
              accessibilityLabel={t('hearing.home.reviewCard')}
            >
              <LinearGradient
                colors={['#4ECDC4', '#44A08D']}
                style={styles.subjectGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.subjectCardIcon}>🔄</Text>
                <Text style={styles.subjectCardText}>{t('hearing.home.reviewCard')}</Text>
                <Text style={styles.subjectCardSubtext}>{t('hearing.home.reviewSubtext')}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.subjectCard}
              onPress={handleGesturesPress}
              accessible={true}
              accessibilityLabel={t('hearing.home.basicSignsCard')}
            >
              <LinearGradient
                colors={['#A8E6CF', '#7FCDCD']}
                style={styles.subjectGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.subjectCardIcon}>👋</Text>
                <Text style={styles.subjectCardText}>{t('hearing.home.basicSignsCard')}</Text>
                <Text style={styles.subjectCardSubtext}>{t('hearing.home.basicSignsSubtext')}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.subjectCard, styles.aiCard]}
              onPress={handleImageLearningPress}
              accessible={true}
              accessibilityLabel={t('hearing.home.imageLearningCard')}
            >
              <LinearGradient
                colors={['#FF6B6B', '#FF8E53', '#FF9A9E']}
                style={styles.subjectGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.aiIconContainer}>
                  <Text style={styles.subjectCardIcon}>🤖</Text>
                  <Text style={styles.aiBadge}>AI</Text>
                </View>
                <Text style={styles.subjectCardText}>{t('hearing.home.imageLearningCard')}</Text>
                <Text style={styles.subjectCardSubtext}>{t('hearing.home.imageLearningSubtext')}</Text>
                <View style={styles.aiFeatures}>
                  <Text style={styles.aiFeature}>📸 {t('hearing.home.camera')}</Text>
                  <Text style={styles.aiFeature}>🖼️ {t('hearing.home.gallery')}</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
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
  loadingContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 30,
  },
  loadingDots: {
    flexDirection: 'row',
    gap: 8,
  },
  loadingDot: {
    fontSize: 20,
    color: '#fff',
    opacity: 0.6,
  },

  // Header
  header: {
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  // Modern Back Button - Icon Only
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  backIcon: {
    fontSize: 40,
    color: Colors.textPrimary,
    fontWeight: '700',
    lineHeight: 40,
    textAlign: 'center',
    includeFontPadding: false,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notificationButton: {
    padding: 8,
  },
  notificationContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellEmoji: {
    fontSize: 24,
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: Colors.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background,
  },
  badgeNumber: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textWhite,
  },
  // Modern Profile Section
  profileContainer: {
    position: 'relative',
  },
  profileImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: Colors.primary,
    elevation: 3,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.cardBackground,
    elevation: 2,
  },
  greetingSection: {
    alignItems: 'flex-start',
  },
  greeting: {
    fontSize: 24,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  pendingCount: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.accent,
  },

  // Main Progress Card
  mainProgressCard: {
    marginHorizontal: 24,
    marginBottom: 30,
    borderRadius: 20,
    elevation: 6,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  progressGradient: {
    borderRadius: 20,
    padding: 24,
  },
  progressContent: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
  },
  leftSection: {
    flex: 1,
    justifyContent: 'space-between',
  },
  rightSection: {
    width: 120,
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 8,
  },
  statItem: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 8,
    padding: 8,
    minHeight: 50,
    justifyContent: 'center',
    flex: 1,
  },
  statIcon: {
    fontSize: 14,
    marginBottom: 2,
  },
  statNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textWhite,
    lineHeight: 16,
  },
  statLabel: {
    fontSize: 9,
    color: Colors.textWhite,
    opacity: 0.9,
    fontWeight: '600',
  },
  pointsSection: {
    marginBottom: 8,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 165, 0, 0.2)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  streakIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  streakText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FF8C00',
  },
  levelContainer: {
    alignItems: 'center',
  },
  levelText: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textWhite,
    marginBottom: 8,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
    marginBottom: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFD700',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textWhite,
    opacity: 0.8,
  },
  pointsNumber: {
    fontSize: 48,
    fontWeight: '800',
    color: Colors.textWhite,
    lineHeight: 48,
  },
  pointsLabel: {
    fontSize: 16,
    color: Colors.textWhite,
    opacity: 0.9,
  },
  goalSection: {
    marginBottom: 20,
  },
  goalText: {
    fontSize: 14,
    color: Colors.textWhite,
    opacity: 0.9,
    lineHeight: 20,
  },
  takeTestButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignSelf: 'flex-start',
  },
  takeTestText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textWhite,
  },

  // Learning Options Section
  subjectsSection: {
    paddingHorizontal: 24,
    marginBottom: 30,
  },
  subjectsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 20,
  },
  subjectsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  subjectCard: {
    width: (width - 60) / 2,
    height: 120,
    borderRadius: 16,
    elevation: 4,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  subjectGradient: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subjectCardIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  subjectCardText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textWhite,
    textAlign: 'center',
    marginBottom: 4,
  },
  subjectCardSubtext: {
    fontSize: 12,
    color: Colors.textWhite,
    opacity: 0.9,
    textAlign: 'center',
  },

  // AI Card Special Styles
  aiCard: {
    borderWidth: 2,
    borderColor: '#FFD700',
    elevation: 8,
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  aiIconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FFD700',
    color: '#FF6B6B',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fff',
  },
  aiFeatures: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
    width: '100%',
  },
  aiFeature: {
    fontSize: 10,
    color: Colors.textWhite,
    opacity: 0.8,
    fontWeight: '600',
  },

});