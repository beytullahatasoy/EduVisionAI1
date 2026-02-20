import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Image,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import TTSService from '../services/TTSService';
import Colors from '../constants/Colors';
import { useNavigation, useRoute } from '@react-navigation/native';
import ApiService from '../services/ApiService';
import Modal from '../components/Modal';

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();

  // Hangi kullanıcı grubundan geldiğini belirle
  const isHearingImpaired = route.name === 'HearingProfile';
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [scoreSummary, setScoreSummary] = useState<any>(null);

  useEffect(() => {
    loadUserProfile();
    const welcomeMessage = async () => {
      if (!isHearingImpaired) {
        await TTSService.speak('Welcome to the profile page. Here you can view and edit your profile information.');
      }
    };
    welcomeMessage();
  }, [isHearingImpaired]);

  const loadUserProfile = async () => {
    try {
      const loggedIn = await ApiService.isLoggedIn();
      setIsLoggedIn(loggedIn);

      if (loggedIn) {
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          const profile = await ApiService.getProfile(userId);
          setUserProfile(profile);

          // Seviye ve puan bilgilerini yükle
          try {
            const summary = await ApiService.getUserScoreSummary(userId);
            setScoreSummary(summary);
          } catch (error) {
            console.log('Seviye bilgileri yüklenirken hata:', error);
          }
        }
      }
    } catch (error) {
      console.log('Profil yüklenirken hata:', error);
      setIsLoggedIn(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isHearingImpaired) {
      await TTSService.speakQuick('Returning to home page.');
    }
    // @ts-ignore
    navigation.goBack();
  };

  const handleEditProfile = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isHearingImpaired) {
      await TTSService.speak('Opening profile edit page.');
    }
    // @ts-ignore
    navigation.navigate('EditProfile' as never);
  };

  const handleSettings = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isHearingImpaired) {
      await TTSService.speak('Opening settings page.');
    }
    // @ts-ignore
    navigation.navigate('Settings' as never);
  };

  const handleProgress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isHearingImpaired) {
      await TTSService.speak('Opening progress report.');
    }
    // @ts-ignore
    navigation.navigate('ProgressReport' as never);
  };

  const handleLogin = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isHearingImpaired) {
      await TTSService.speak('Redirecting to login page.');
    }
    // @ts-ignore
    navigation.navigate('Login' as never);
  };

  const handleLogout = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setShowLogoutModal(true);
    if (!isHearingImpaired) {
      await TTSService.speak('Are you sure you want to log out?');
    }
  };

  const handleLogoutConfirm = async () => {
    setShowLogoutModal(false);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    try {
      // Token'ı temizle
      await ApiService.setAuthToken('');
      await ApiService.setCurrentUserId('');

      if (!isHearingImpaired) {
        await TTSService.speak('Logged out successfully.');
      }
      // @ts-ignore
      navigation.navigate('Auth' as never);
    } catch (error) {
      console.log('Çıkış yaparken hata:', error);
      if (!isHearingImpaired) {
        await TTSService.speak('An error occurred while logging out.');
      }
    }
  };

  const handleLogoutCancel = async () => {
    setShowLogoutModal(false);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!isHearingImpaired) {
      await TTSService.speak('Logout cancelled.');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading Profile...</Text>
      </SafeAreaView>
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
            <Text style={styles.title}>Profile</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Profile Info Section */}
          <View style={styles.profileSection}>
            <View style={styles.profileImageContainer}>
              {userProfile?.profile_image ? (
                <Image
                  source={{ uri: userProfile.profile_image }}
                  style={styles.profileImage}
                />
              ) : (
                <View style={styles.defaultProfileImage}>
                  <Text style={styles.defaultProfileText}>👤</Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.editImageButton}
                onPress={handleEditProfile}
                accessible={true}
                accessibilityLabel="Edit profile photo"
              >
                <Text style={styles.editImageIcon}>📷</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.username}>
              {userProfile?.username || 'User'}
            </Text>
          </View>

          {/* Stats Section */}
          <View style={styles.statsSection}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{scoreSummary?.total_score || 0}</Text>
              <Text style={styles.statLabel}>Total Score</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{scoreSummary?.current_level || 1}</Text>
              <Text style={styles.statLabel}>Level</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {(scoreSummary?.alphabet_count || 0) +
                  (scoreSummary?.numbers_count || 0) +
                  (scoreSummary?.hearing_alphabet_count || 0) +
                  (scoreSummary?.hearing_numbers_count || 0)}
              </Text>
              <Text style={styles.statLabel}>Total Practice</Text>
            </View>
          </View>

          {/* Menu Section */}
          <View style={styles.menuSection}>
            {isLoggedIn ? (
              <>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={handleEditProfile}
                  accessible={true}
                  accessibilityLabel="Edit profile information"
                >
                  <View style={styles.menuItemLeft}>
                    <Text style={styles.menuIcon}>✏️</Text>
                    <Text style={styles.menuText}>Edit Profile Information</Text>
                  </View>
                  <Text style={styles.menuArrow}>›</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={handleProgress}
                  accessible={true}
                  accessibilityLabel="Progress report"
                >
                  <View style={styles.menuItemLeft}>
                    <Text style={styles.menuIcon}>📊</Text>
                    <Text style={styles.menuText}>Progress Report</Text>
                  </View>
                  <Text style={styles.menuArrow}>›</Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.loginPromptCard}>
                <Text style={styles.loginPromptIcon}>🔐</Text>
                <Text style={styles.loginPromptTitle}>Log In</Text>
                <Text style={styles.loginPromptText}>
                  You need to log in to edit your profile information and view your progress report.
                </Text>
                <TouchableOpacity
                  style={styles.loginPromptButton}
                  onPress={handleLogin}
                  accessible={true}
                  accessibilityLabel="Log in"
                >
                  <Text style={styles.loginPromptButtonText}>Log In</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Ayarlar butonu sadece görme engelliler için göster */}
            {!isHearingImpaired && (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleSettings}
                accessible={true}
                accessibilityLabel="Settings"
              >
                <View style={styles.menuItemLeft}>
                  <Text style={styles.menuIcon}>⚙️</Text>
                  <Text style={styles.menuText}>Settings</Text>
                </View>
                <Text style={styles.menuArrow}>›</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.menuItem, styles.logoutItem]}
              onPress={handleLogout}
              accessible={true}
              accessibilityLabel="Log out"
            >
              <View style={styles.menuItemLeft}>
                <Text style={styles.menuIcon}>🚪</Text>
                <Text style={[styles.menuText, styles.logoutText]}>Log Out</Text>
              </View>
              <Text style={[styles.menuArrow, styles.logoutArrow]}>›</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        type="error"
        title="Log Out"
        message="Are you sure you want to log out of your account?"
        onClose={handleLogoutCancel}
        buttonText="Yes"
        onButtonPress={handleLogoutConfirm}
        showProfileIcon={false}
        showIndicators={true}
        secondaryButtonText="Cancel"
        onSecondaryButtonPress={handleLogoutCancel}
      />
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
    backgroundColor: '#667eea',
  },
  loadingText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '500',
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

  // Profile Section
  profileSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 30,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  defaultProfileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  defaultProfileText: {
    fontSize: 48,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  editImageButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  editImageIcon: {
    fontSize: 16,
  },
  username: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },

  // Stats Section
  statsSection: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 30,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },

  // Menu Section
  menuSection: {
    paddingHorizontal: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIcon: {
    fontSize: 20,
    marginRight: 16,
  },
  menuText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#fff',
    flex: 1,
  },
  menuArrow: {
    fontSize: 20,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '300',
  },
  logoutItem: {
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    borderColor: 'rgba(255, 59, 48, 0.3)',
  },
  logoutText: {
    color: '#ff3b30',
  },
  logoutArrow: {
    color: '#ff3b30',
  },

  // Login Prompt Styles
  loginPromptCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  loginPromptIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  loginPromptTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  loginPromptText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  loginPromptButton: {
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
  loginPromptButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
  },
});

export default ProfileScreen;
