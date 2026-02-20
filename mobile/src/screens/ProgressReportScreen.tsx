import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import TTSService from '../services/TTSService';
import Colors from '../constants/Colors';
import { useNavigation } from '@react-navigation/native';
import ApiService from '../services/ApiService';

const { width } = Dimensions.get('window');

export const ProgressReportScreen: React.FC = () => {
  const navigation = useNavigation();
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [scoreSummary, setScoreSummary] = useState<any>(null);
  const [userScores, setUserScores] = useState<any>(null);

  useEffect(() => {
    loadProgressData();
    const welcomeMessage = async () => {
      await TTSService.speak('Welcome to the progress report page. Here you can view all your learning data.');
    };
    welcomeMessage();
  }, []);

  const loadProgressData = async () => {
    try {
      const loggedIn = await ApiService.isLoggedIn();
      setIsLoggedIn(loggedIn);

      if (loggedIn) {
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          // Profil bilgilerini yükle
          const profile = await ApiService.getProfile(userId);
          setUserProfile(profile);

          // Puan ve seviye bilgilerini yükle
          const summary = await ApiService.getUserScoreSummary(userId);
          setScoreSummary(summary);

          // Detaylı puan verilerini yükle
          const scores = await ApiService.getUserScores(userId);
          setUserScores(scores);
        }
      }
    } catch (error) {
      console.log('İlerleme verileri yüklenirken hata:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    TTSService.speak('Returning to profile page.');
    navigation.goBack();
  };

  if (isLoading) {
    return (
      <LinearGradient
        colors={[Colors.primary, '#8B5CF6']}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading progress report...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (!isLoggedIn) {
    return (
      <LinearGradient
        colors={[Colors.primary, '#8B5CF6']}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Login required</Text>
            <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={[Colors.primary, '#8B5CF6']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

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

          <Text style={styles.headerTitle}>Progress Report</Text>

          <View style={styles.placeholder} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}
        >
          {/* Genel İstatistikler */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>General Statistics</Text>

            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statIcon}>⭐</Text>
                <Text style={styles.statNumber}>{scoreSummary?.current_level || 1}</Text>
                <Text style={styles.statLabel}>Level</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statIcon}>🏆</Text>
                <Text style={styles.statNumber}>{scoreSummary?.total_score || 0}</Text>
                <Text style={styles.statLabel}>Total Score</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statIcon}>🔥</Text>
                <Text style={styles.statNumber}>{scoreSummary?.current_streak || 0}</Text>
                <Text style={styles.statLabel}>Daily Streak</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statIcon}>📚</Text>
                <Text style={styles.statNumber}>
                  {(scoreSummary?.alphabet_count || 0) +
                    (scoreSummary?.numbers_count || 0) +
                    (scoreSummary?.hearing_alphabet_count || 0) +
                    (scoreSummary?.hearing_numbers_count || 0)}
                </Text>
                <Text style={styles.statLabel}>Total Practice</Text>
              </View>
            </View>
          </View>

          {/* Alphabet Progress */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Alphabet Progress</Text>

            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Letter Practice</Text>
                <Text style={styles.progressCount}>{scoreSummary?.alphabet_count || 0} times</Text>
              </View>

              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, ((scoreSummary?.alphabet_count || 0) / 26) * 100)}%`
                    }
                  ]}
                />
              </View>
            </View>
          </View>

          {/* Numbers Progress */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Numbers Progress</Text>

            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Number Practice</Text>
                <Text style={styles.progressCount}>{scoreSummary?.numbers_count || 0} times</Text>
              </View>

              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, ((scoreSummary?.numbers_count || 0) / 10) * 100)}%`
                    }
                  ]}
                />
              </View>
            </View>
          </View>

          {/* Sign Language Alphabet Progress */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sign Language Alphabet Progress</Text>

            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Sign Language Letter Practice</Text>
                <Text style={styles.progressCount}>{scoreSummary?.hearing_alphabet_count || 0} times</Text>
              </View>

              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, ((scoreSummary?.hearing_alphabet_count || 0) / 26) * 100)}%`
                    }
                  ]}
                />
              </View>
            </View>
          </View>

          {/* Sign Language Numbers Progress */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sign Language Numbers Progress</Text>

            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Sign Language Number Practice</Text>
                <Text style={styles.progressCount}>{scoreSummary?.hearing_numbers_count || 0} times</Text>
              </View>

              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, ((scoreSummary?.hearing_numbers_count || 0) / 10) * 100)}%`
                    }
                  ]}
                />
              </View>
            </View>
          </View>

          {/* Level Progress */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Level Progress</Text>

            <View style={styles.levelCard}>
              <View style={styles.levelHeader}>
                <Text style={styles.levelTitle}>Level {scoreSummary?.current_level || 1}</Text>
                <Text style={styles.levelSubtitle}>
                  {scoreSummary?.total_score || 0} / {scoreSummary?.next_level_score || 100} points
                </Text>
              </View>

              <View style={styles.levelProgressBar}>
                <View
                  style={[
                    styles.levelProgressFill,
                    {
                      width: `${Math.min(100, ((scoreSummary?.total_score || 0) / (scoreSummary?.next_level_score || 100)) * 100)}%`
                    }
                  ]}
                />
              </View>

              <Text style={styles.levelProgressText}>
                {(scoreSummary?.next_level_score || 100) - (scoreSummary?.total_score || 0)} points until next level
              </Text>
            </View>
          </View>

          {/* Detailed Scores */}
          {userScores && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Detailed Scores</Text>

              {/* Alphabet Scores */}
              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>Alphabet Scores</Text>
                <View style={styles.detailGrid}>
                  {Object.entries(userScores.alphabet_scores || {}).map(([letter, points]) => (
                    <View key={letter} style={styles.detailItem}>
                      <Text style={styles.detailLetter}>{letter}</Text>
                      <Text style={styles.detailPoints}>{points as number}p</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Number Scores */}
              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>Number Scores</Text>
                <View style={styles.detailGrid}>
                  {Object.entries(userScores.numbers_scores || {}).map(([number, points]) => (
                    <View key={number} style={styles.detailItem}>
                      <Text style={styles.detailLetter}>{number}</Text>
                      <Text style={styles.detailPoints}>{points as number}p</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Sign Language Alphabet Scores */}
              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>Sign Language Alphabet Scores</Text>
                <View style={styles.detailGrid}>
                  {Object.entries(userScores.hearing_alphabet_scores || {}).map(([letter, points]) => (
                    <View key={letter} style={styles.detailItem}>
                      <Text style={styles.detailLetter}>{letter}</Text>
                      <Text style={styles.detailPoints}>{points as number}p</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Sign Language Number Scores */}
              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>Sign Language Number Scores</Text>
                <View style={styles.detailGrid}>
                  {Object.entries(userScores.hearing_numbers_scores || {}).map(([number, points]) => (
                    <View key={number} style={styles.detailItem}>
                      <Text style={styles.detailLetter}>{number}</Text>
                      <Text style={styles.detailPoints}>{points as number}p</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* Account Info */}
          <View style={[styles.section, styles.lastSection]}>
            <Text style={styles.sectionTitle}>Account Information</Text>

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Username</Text>
                <Text style={styles.infoValue}>{userProfile?.username || 'Unknown'}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{userProfile?.email || 'Unknown'}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone</Text>
                <Text style={styles.infoValue}>{userProfile?.phone || 'Not specified'}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Speech Rate</Text>
                <Text style={styles.infoValue}>{(userProfile?.speech_rate || 0.5)}x</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Registration Date</Text>
                <Text style={styles.infoValue}>
                  {userProfile?.created_at ?
                    new Date(userProfile.created_at).toLocaleDateString('en-US') :
                    'Unknown'
                  }
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: Colors.textWhite,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 18,
    color: Colors.textWhite,
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: '600',
  },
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textWhite,
  },
  backIcon: {
    fontSize: 24,
    color: Colors.textWhite,
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textWhite,
  },
  placeholder: {
    width: 50,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 32,
  },
  lastSection: {
    marginBottom: 60,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textWhite,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: (width - 60) / 2,
    backgroundColor: Colors.textWhite,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  progressCard: {
    backgroundColor: Colors.textWhite,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  progressCount: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  levelCard: {
    backgroundColor: Colors.textWhite,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  levelHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  levelTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 4,
  },
  levelSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  levelProgressBar: {
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    marginBottom: 12,
    overflow: 'hidden',
  },
  levelProgressFill: {
    height: '100%',
    backgroundColor: '#FFD700',
    borderRadius: 6,
  },
  levelProgressText: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  detailCard: {
    backgroundColor: Colors.textWhite,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 16,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 60,
  },
  detailLetter: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  detailPoints: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  infoCard: {
    backgroundColor: Colors.textWhite,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
});

export default ProgressReportScreen;
