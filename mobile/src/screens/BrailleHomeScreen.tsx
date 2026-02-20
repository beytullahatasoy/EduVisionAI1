import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Dimensions,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import TTSService from "../services/TTSService";
import Colors from "../constants/Colors";
import { useNavigation } from "@react-navigation/native";
import ApiService from "../services/ApiService";
import { useLanguage } from "../contexts/LanguageContext";

const { width } = Dimensions.get("window");

export const BrailleHomeScreen: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [username, setUsername] = useState<string>("student");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [alphabetCount, setAlphabetCount] = useState<number>(0);
  const [numbersCount, setNumbersCount] = useState<number>(0);
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [nextLevelScore, setNextLevelScore] = useState<number>(100);
  const [streak, setStreak] = useState<number>(0);
  const navigation = useNavigation();
  const { t, language } = useLanguage();

  useEffect(() => {
    const welcomeToBraille = async () => {
      // TTS dilini güncelle
      await TTSService.setLanguage(language);

      // Kullanıcı adını yükle
      await loadUserProfile();

      setIsLoading(false);

      // Hoş geldin mesajı
      setTimeout(async () => {
        await TTSService.speak(t("braille.home.welcomeMessage"));
      }, 1000);
    };

    welcomeToBraille();
  }, [language]);

  // Ekran focus olduğunda puanları yenile
  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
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
          setUsername(profile.username || t("braille.home.student"));
          setProfileImage(profile.profile_image || null);
          setTotalScore(profile.total_score || 0);

          // Kullanıcının ses hızını yükle
          if (profile.speech_rate) {
            TTSService.setSpeechRate(profile.speech_rate);
          }

          // Kullanıcının çalışma sayılarını ve seviye bilgilerini yükle
          try {
            const scoreSummary = await ApiService.getUserScoreSummary(userId);
            setAlphabetCount(scoreSummary.alphabet_count || 0);
            setNumbersCount(scoreSummary.numbers_count || 0);
            setCurrentLevel(scoreSummary.current_level || 1);
            setNextLevelScore(scoreSummary.next_level_score || 100);
            setStreak(scoreSummary.current_streak || 0);
          } catch (error) {
            console.log("Çalışma sayıları yüklenirken hata:", error);
          }
        }
      }
    } catch (error) {
      console.log("Profil yüklenirken hata:", error);
      // Hata durumunda varsayılan değer kalsın
    }
  };

  // Geri dönüş (buton, jest veya donanım tuşu) ile bu ekrandan ayrılırken TTS bildirimi yap
  useEffect(() => {
    // @ts-ignore - navigation dinleyicisi tür uyumsuzluğu uyarısı bastırılıyor
    const unsubscribe = navigation.addListener("beforeRemove", () => {
      TTSService.speak(t("braille.home.returningHome"));
    });
    return unsubscribe;
  }, [navigation, language]);

  const handleAlphabetPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    // Kısa TTS geri bildirimi ve ardından navigasyon
    await TTSService.speakQuick(t("braille.home.alphabetSelected"));
    setTimeout(() => {
      // @ts-ignore
      navigation.navigate("BrailleAlphabet" as never);
    }, 800);
  };

  const handleNumbersPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await TTSService.speakQuick(t("braille.home.numbersSelected"));
    setTimeout(() => {
      // @ts-ignore
      navigation.navigate("BrailleNumbers" as never);
    }, 800);
  };

  // BrailleHomeScreen.tsx
  const handleAnimalsPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await TTSService.speakQuick(t("braille.home.animalsSelected"));
    setTimeout(() => {
      // @ts-ignore
      navigation.navigate("AnimalPractice" as never);
    }, 800);
  };

  const handlePracticePress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await TTSService.speak(t("braille.home.practiceSelected"));
    setTimeout(() => {
      // TODO: Tekrar ekranı eklendiğinde navigate
    }, 2000);
  };

  const handleStoriesPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await TTSService.speakQuick(t("braille.home.storiesSelected"));
    // @ts-ignore
    navigation.navigate("BrailleStory" as never);
  };

  const handleDotTutorialPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await TTSService.speak(t("braille.home.dotTutorialSelected"));
    setTimeout(() => {
      // @ts-ignore
      navigation.navigate("BrailleDotTutorial" as never);
    }, 2000);
  };

  const handleGoBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // @ts-ignore
    navigation.goBack();
  };

  const handleProfilePress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const isLoggedIn = await ApiService.isLoggedIn();

      if (isLoggedIn) {
        await TTSService.speakQuick(t("braille.home.profileOpening"));
        setTimeout(() => {
          // @ts-ignore
          navigation.navigate("Profile" as never);
        }, 800);
      } else {
        await TTSService.speak(t("braille.home.profileLoginRequired"));
        setTimeout(() => {
          // @ts-ignore
          navigation.navigate("Login" as never);
        }, 2000);
      }
    } catch (error) {
      console.log("Token kontrolü hatası:", error);
      await TTSService.speak(t("braille.home.error"));
    }
  };

  if (isLoading) {
    return (
      <LinearGradient
        colors={["#667eea", "#764ba2"]}
        style={styles.loadingContainer}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <SafeAreaView style={styles.loadingSafeArea}>
          <Text style={styles.loadingText}>{t("braille.home.loading")}</Text>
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
              onPress={handleGoBack}
              accessible={true}
              accessibilityLabel="Go back"
            >
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>

            <View style={styles.headerIcons}>
              {/* Streak Indicator */}
              <View style={styles.streakContainer}>
                <Text style={styles.streakIcon}>🔥</Text>
                <Text style={styles.streakText}>
                  {streak} {t("braille.home.streak")}
                </Text>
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
                    source={require("../../assets/bear.png")}
                    style={styles.profileImage}
                  />
                )}
                <View style={styles.onlineIndicator} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.greetingSection}>
            <Text style={styles.greeting}>
              {t("braille.home.hello")} {username},
            </Text>
            <View style={styles.statusRow}>
              <Text style={styles.statusText}>
                {t("braille.home.thisWeek")}{" "}
              </Text>
              <Text style={styles.pendingCount}>
                3 {t("braille.home.pendingLessons")}
              </Text>
              <Text style={styles.statusText}>
                {" "}
                {t("braille.home.youHave")}
              </Text>
            </View>
          </View>
        </View>

        {/* Learning Options */}
        <View style={styles.subjectsSection}>
          <Text style={styles.subjectsTitle}>
            {t("braille.home.learningOptions")}
          </Text>

          <View style={styles.subjectsGrid}>
            <TouchableOpacity
              style={[styles.subjectCard, { backgroundColor: "#4A90E2" }]}
              onPress={handleAlphabetPress}
            >
              <LinearGradient
                colors={["#4A90E2", "#7B68EE"]}
                style={styles.subjectGradient}
              >
                <Text style={styles.subjectCardIcon}>⠁⠃⠉</Text>
                <Text style={styles.subjectCardText}>
                  {t("braille.home.alphabetCard")}
                </Text>
                <Text style={styles.subjectCardSubtext}>
                  {t("braille.home.alphabetSubtext")}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.subjectCard, { backgroundColor: "#FF6B6B" }]}
              onPress={handleNumbersPress}
            >
              <LinearGradient
                colors={["#FF6B6B", "#FF8E53"]}
                style={styles.subjectGradient}
              >
                <Text style={styles.subjectCardIcon}>⠼⠁⠃⠉</Text>
                <Text style={styles.subjectCardText}>
                  {t("braille.home.numbersCard")}
                </Text>
                <Text style={styles.subjectCardSubtext}>
                  {t("braille.home.numbersSubtext")}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.subjectCard, { backgroundColor: "#34C759" }]}
              onPress={handleAnimalsPress}
              accessible
              accessibilityLabel={t("braille.home.animalsCard")}
            >
              <LinearGradient
                colors={["#34C759", "#0FB9B1"]}
                style={styles.subjectGradient}
              >
                <Text style={styles.subjectCardIcon}>🐾</Text>
                <Text style={styles.subjectCardText}>
                  {t("braille.home.animalsCard")}
                </Text>
                <Text style={styles.subjectCardSubtext}>
                  {t("braille.home.animalsSubtext")}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.subjectCard, { backgroundColor: "#A855F7" }]}
              onPress={handlePracticePress}
            >
              <LinearGradient
                colors={["#A855F7", "#EC4899"]}
                style={styles.subjectGradient}
              >
                <Text style={styles.subjectCardIcon}>🎯</Text>
                <Text style={styles.subjectCardText}>
                  {t("braille.home.practiceCard")}
                </Text>
                <Text style={styles.subjectCardSubtext}>
                  {t("braille.home.practiceSubtext")}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.subjectCard, { backgroundColor: "#10B981" }]}
              onPress={handleDotTutorialPress}
            >
              <LinearGradient
                colors={["#10B981", "#059669"]}
                style={styles.subjectGradient}
              >
                <Text style={styles.subjectCardIcon}>📍</Text>
                <Text style={styles.subjectCardText}>
                  {t("braille.home.dotTutorialCard")}
                </Text>
                <Text style={styles.subjectCardSubtext}>
                  {t("braille.home.dotTutorialSubtext")}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.subjectCard, { backgroundColor: "#F59E0B" }]}
              onPress={handleStoriesPress}
            >
              <LinearGradient
                colors={["#F59E0B", "#D97706"]}
                style={styles.subjectGradient}
              >
                <Text style={styles.subjectCardIcon}>📖</Text>
                <Text style={styles.subjectCardText}>{t("Stories")}</Text>
                <Text style={styles.subjectCardSubtext}>
                  {t("Practise with stories")}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Progress Card */}
        <View style={styles.mainProgressCard}>
          <LinearGradient
            colors={["#4A90E2", "#7B68EE"]}
            style={styles.progressGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.progressContent}>
              <View style={styles.leftSection}>
                <View style={styles.pointsSection}>
                  <View style={styles.levelContainer}>
                    <Text style={styles.levelText}>
                      {t("braille.home.level")} {currentLevel}
                    </Text>
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.min(100, (totalScore / nextLevelScore) * 100)}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.progressText}>
                      {totalScore} / {nextLevelScore} {t("braille.home.points")}
                    </Text>
                  </View>
                </View>

                <View style={styles.goalSection}>
                  <Text style={styles.goalText}>
                    {t("braille.home.goalText")}
                  </Text>
                </View>

                <TouchableOpacity style={styles.takeTestButton}>
                  <Text style={styles.takeTestText}>
                    {t("braille.home.startTest")}
                  </Text>
                </TouchableOpacity>

                {/* Stats Row - Test Button Altında */}
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statIcon}>📚</Text>
                    <Text style={styles.statNumber}>{alphabetCount}</Text>
                    <Text style={styles.statLabel}>
                      {t("braille.home.letter")}
                    </Text>
                  </View>

                  <View style={styles.statItem}>
                    <Text style={styles.statIcon}>🔢</Text>
                    <Text style={styles.statNumber}>{numbersCount}</Text>
                    <Text style={styles.statLabel}>
                      {t("braille.home.number")}
                    </Text>
                  </View>

                  <View style={styles.statItem}>
                    <Text style={styles.statIcon}>⭐</Text>
                    <Text style={styles.statNumber}>{currentLevel}</Text>
                    <Text style={styles.statLabel}>
                      {t("braille.home.levelLabel")}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
  },
  loadingSafeArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
    textAlign: "center",
  },

  // Header
  header: {
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  // Modern Back Button - Icon Only
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.cardBackground,
    alignItems: "center",
    justifyContent: "center",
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
    fontWeight: "700",
    lineHeight: 40,
    textAlign: "center",
    includeFontPadding: false,
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  notificationButton: {
    padding: 8,
  },
  notificationContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  bellEmoji: {
    fontSize: 24,
  },
  notificationBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: Colors.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.background,
  },
  badgeNumber: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.textWhite,
  },
  // Modern Profile Section
  profileContainer: {
    position: "relative",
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
    position: "absolute",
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
    alignItems: "flex-start",
  },
  greeting: {
    fontSize: 24,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  pendingCount: {
    fontSize: 16,
    fontWeight: "600",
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
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "space-between",
  },
  leftSection: {
    flex: 1,
    justifyContent: "space-between",
  },
  rightSection: {
    width: 120,
    justifyContent: "center",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    gap: 8,
  },
  statItem: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 8,
    padding: 8,
    minHeight: 50,
    justifyContent: "center",
    flex: 1,
  },
  statIcon: {
    fontSize: 14,
    marginBottom: 2,
  },
  statNumber: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.textWhite,
    lineHeight: 16,
  },
  statLabel: {
    fontSize: 9,
    color: Colors.textWhite,
    opacity: 0.9,
    fontWeight: "600",
  },
  pointsSection: {
    marginBottom: 8,
  },
  streakContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 165, 0, 0.2)",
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
    fontWeight: "600",
    color: "#FF8C00",
  },
  levelContainer: {
    alignItems: "center",
  },
  levelText: {
    fontSize: 24,
    fontWeight: "800",
    color: Colors.textWhite,
    marginBottom: 8,
  },
  progressBar: {
    width: "100%",
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: 4,
    marginBottom: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#FFD700",
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.textWhite,
    opacity: 0.8,
  },
  pointsNumber: {
    fontSize: 48,
    fontWeight: "800",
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
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignSelf: "flex-start",
  },
  takeTestText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.textWhite,
  },

  // Subjects Section
  subjectsSection: {
    paddingHorizontal: 24,
    marginBottom: 30,
  },
  subjectsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: 16,
  },
  subjectsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  subjectCard: {
    width: "48%",
    height: 160, // Arttırıldı (100 -> 160)
    borderRadius: 20,
    overflow: "hidden",
    elevation: 4,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    marginBottom: 16,
  },
  subjectGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },

  subjectCardIcon: {
    fontSize: 32, // Arttırıldı (18 -> 32)
    marginBottom: 8,
    textAlign: "center",
  },
  subjectCardText: {
    fontSize: 18, // Arttırıldı (14 -> 18)
    fontWeight: "600",
    color: Colors.textWhite,
    textAlign: "center",
    marginBottom: 2,
  },
  subjectCardSubtext: {
    fontSize: 10,
    color: Colors.textWhite,
    opacity: 0.8,
    textAlign: "center",
  },
});
