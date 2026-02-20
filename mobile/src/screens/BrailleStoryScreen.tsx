import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    ActivityIndicator,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import TTSService from '../services/TTSService';
import StoryService from '../services/StoryService';
import Colors from '../constants/Colors';
import { BRAILLE_ALPHABET } from '../constants/BrailleData';
import { useLanguage } from '../contexts/LanguageContext';

interface Story {
    story: string;
    question: string;
    answer: string;
}

export const BrailleStoryScreen: React.FC = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [story, setStory] = useState<Story | null>(null);
    const [selectedDots, setSelectedDots] = useState<boolean[]>([false, false, false, false, false, false]);
    const [showQuestion, setShowQuestion] = useState(false);
    const [attemptCount, setAttemptCount] = useState(0);
    const [storyCount, setStoryCount] = useState(1); // 1 to 10

    const navigation = useNavigation();
    const { t, language } = useLanguage();

    useEffect(() => {
        TTSService.setLanguage(language);
        loadNewStory();

        // Cleanup
        return () => {
            TTSService.stop();
        };
    }, [language]);

    const loadNewStory = async () => {
        setIsLoading(true);
        setShowQuestion(false);
        setSelectedDots([false, false, false, false, false, false]);
        setAttemptCount(0);

        try {
            if (storyCount > 1) {
                await TTSService.speakQuick("Preparing next story...");
            } else {
                await TTSService.speakQuick("Generating story...");
            }

            const newStory = await StoryService.generateStory();
            setStory(newStory);
            setIsLoading(false);

            // Hikayeyi oku
            setTimeout(async () => {
                await TTSService.speak(newStory.story);
                // Ardından soruyu oku
                setTimeout(async () => {
                    setShowQuestion(true);
                    await TTSService.speak("Question: " + newStory.question);
                    await TTSService.speak("Enter the first letter of the answer.");
                }, 8000);
            }, 500);

        } catch (error) {
            console.log('Story Error:', error);
            await TTSService.speak("An error occurred while loading the story. Retrying.");
            setIsLoading(false);
        }
    };

    const handleDotPress = async (dotIndex: number) => {
        if (!story) return;

        const targetLetter = story.answer.toUpperCase();
        const brailleChar = BRAILLE_ALPHABET.find(b => b.letter === targetLetter);

        if (!brailleChar) return;

        // NumberScreen logic: Only active if correct
        const isCorrectDot = brailleChar.pattern[dotIndex];

        if (isCorrectDot) {
            // Zaten seçiliyse işlem yapma (toggle yok, sadece activate)
            if (selectedDots[dotIndex]) return;

            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

            const newSelectedDots = [...selectedDots];
            newSelectedDots[dotIndex] = true;
            setSelectedDots(newSelectedDots);

            TTSService.speakQuick(`Dot ${dotIndex + 1}`);

            // Check completion quite quickly
            setTimeout(() => {
                checkIfComplete(newSelectedDots, brailleChar.pattern);
            }, 200);
        } else {
            // Yanlış nokta - NumberScreen gibi sessiz veya çok hafif feedback
            // Kullanıcı "sadece doğru kısımlar aktifti" dediği için burada işlem yapmıyoruz
        }
    };

    const checkIfComplete = async (currentDots: boolean[], targetPattern: boolean[]) => {
        // Tüm gerekli noktalar seçildi mi?
        const isComplete = targetPattern.every((shouldBeSelected, index) => {
            if (shouldBeSelected) {
                return currentDots[index];
            }
            return true;
        });

        if (isComplete) {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

            if (!story) return;
            const targetLetter = story.answer.toUpperCase();

            await TTSService.speak(`Great! The correct answer is ${targetLetter}.`);

            if (storyCount < 10) {
                setStoryCount(p => p + 1);
                setTimeout(loadNewStory, 3000);
            } else {
                await TTSService.speak("Congratulations! You have completed all stories. Returning to home.");
                setTimeout(() => navigation.goBack(), 4000);
            }
        }
    };

    const repeatStory = async () => {
        if (story) {
            await TTSService.speak(story.story);
            setTimeout(async () => {
                await TTSService.speak("Question: " + story.question);
            }, 5000);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header - BrailleNumbersScreen Style */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                    accessible={true}
                    accessibilityLabel={t('common.back')}
                >
                    <Text style={styles.backIcon}>‹</Text>
                </TouchableOpacity>

                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Audio Story</Text>
                    <Text style={styles.progressText}>{storyCount} / 10</Text>
                </View>

                <View style={styles.headerRightButtons}>
                    {/* Hikaye tekrar butonu */}
                    <TouchableOpacity
                        style={styles.repeatButton}
                        onPress={repeatStory}
                        accessible={true}
                        accessibilityLabel="Repeat Story"
                    >
                        <Text style={styles.repeatIcon}>🔁</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.loadingText}>Writing...</Text>
                </View>
            ) : (
                <>
                    {/* Story Content Section (Replaces Letter Section) */}
                    <TouchableOpacity
                        style={styles.storySection}
                        onPress={() => story && TTSService.speak(showQuestion ? story.question : story.story)}
                        activeOpacity={0.9}
                    >
                        {!showQuestion ? (
                            <Text style={styles.storyText}>{story?.story}</Text>
                        ) : (
                            <View>
                                <Text style={styles.questionLabel}>QUESTION</Text>
                                <Text style={styles.questionText}>{story?.question}</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Braille Grid Section - BrailleNumbersScreen Style */}
                    <View style={styles.brailleContainer}>
                        <Text style={styles.gridTitle}>
                            Enter the first letter of the answer
                        </Text>

                        <View style={styles.brailleGrid}>
                            {/* Sol Sütun (1,2,3) */}
                            <View style={styles.column}>
                                {[0, 1, 2].map((dotIndex) => (
                                    <TouchableOpacity
                                        key={dotIndex}
                                        style={[
                                            styles.brailleDot,
                                            selectedDots[dotIndex] && styles.brailleDotSelected
                                        ]}
                                        onPress={() => handleDotPress(dotIndex)}
                                        accessible={true}
                                        accessibilityLabel={`Dot ${dotIndex + 1}`}
                                    >
                                        <Text style={styles.dotNumber}>{dotIndex + 1}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* Sağ Sütun (4,5,6) */}
                            <View style={styles.column}>
                                {[3, 4, 5].map((dotIndex) => (
                                    <TouchableOpacity
                                        key={dotIndex}
                                        style={[
                                            styles.brailleDot,
                                            selectedDots[dotIndex] && styles.brailleDotSelected
                                        ]}
                                        onPress={() => handleDotPress(dotIndex)}
                                        accessible={true}
                                        accessibilityLabel={`Dot ${dotIndex + 1}`}
                                    >
                                        <Text style={styles.dotNumber}>{dotIndex + 1}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>

                    <View style={styles.bottomSpace} />
                </>
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 20,
        fontSize: 20,
        fontWeight: '600',
        color: Colors.textPrimary,
    },

    // Header Styles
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
    headerRightButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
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

    // Story Section (Replaces Letter Section)
    storySection: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 20,
        paddingHorizontal: 20,
        backgroundColor: Colors.cardBackground,
        marginHorizontal: 20,
        borderRadius: 12,
        elevation: 2,
        marginBottom: 20,
        minHeight: 180, // Hikaye için biraz daha alan
    },
    storyText: {
        fontSize: 18,
        lineHeight: 28,
        fontWeight: '600',
        color: Colors.textPrimary,
        textAlign: 'center',
    },
    questionLabel: {
        fontSize: 14,
        color: Colors.accent,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 8,
    },
    questionText: {
        fontSize: 22,
        fontWeight: '800',
        color: Colors.primary,
        textAlign: 'center',
    },

    // Braille Grid Styles (Exact Copy)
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
    },
    brailleDotSelected: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
        elevation: 6,
    },
    dotNumber: {
        fontSize: 36,
        fontWeight: '800',
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 40, // Dikey ortalama için
    },
    bottomSpace: {
        paddingBottom: 30,
    },
});
