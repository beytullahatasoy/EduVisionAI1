// mobile/src/screens/AnimalPracticeScreen.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from "react-native";
import * as Haptics from "expo-haptics";
import { useNavigation } from "@react-navigation/native";
import Colors from "../constants/Colors";
import TTS from "../services/TTSService";
import ApiService from "../services/ApiService";
import { playUrlWithCache } from "../services/AudioService";
import { BRAILLE_ALPHABET, BRAILLE_POSITIONS, BrailleLetter } from "../constants/BrailleData";
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from "expo-av";

const ANIMALS: { label: string; q: string }[] = [
  { label: "CAT", q: "cat meow" },
  { label: "BIRD", q: "bird chirp" },
  { label: "SHEEP", q: "sheep bleat" },
  { label: "DUCK", q: "duck quack" },
  { label: "CHICKEN", q: "chicken cluck" },
  { label: "OWL", q: "owl hoot" },
  { label: "WOLF", q: "wolf howl" },
  { label: "ELEPHANT", q: "elephant trumpet" },
  { label: "LION", q: "lion roar" }
];

const normalizeLetter = (ch: string) => {
  const map: Record<string, string> = {
    Ç: "C", Ğ: "G", İ: "I", Ö: "O", Ş: "S", Ü: "U",
    ç: "C", ğ: "G", ı: "I", ö: "O", ş: "S", ü: "U",
  };
  const upper = ch.toUpperCase();
  return map[upper] || upper;
};

export default function AnimalPracticeScreen() {
  const navigation = useNavigation<any>();

  const [animalIndex, setAnimalIndex] = useState(0);
  const animal = ANIMALS[animalIndex];
  const wordOriginal = animal.label;

  const wordNorm = useMemo(
    () => wordOriginal.split("").map(normalizeLetter).join(""),
    [wordOriginal]
  );

  const letters = useMemo(() => wordNorm.split("").filter(Boolean), [wordNorm]);
  const [letterIndex, setLetterIndex] = useState(0);
  const currentLetterChar = letters[letterIndex] || "";
  const currentBraille: BrailleLetter | undefined = useMemo(
    () => BRAILLE_ALPHABET.find((b) => b.letter.toUpperCase() === currentLetterChar),
    [currentLetterChar]
  );

  const [selectedDots, setSelectedDots] = useState<boolean[]>([false, false, false, false, false, false]);
  const [score, setScore] = useState(0);
  const [sessionCompletedLetters, setSessionCompletedLetters] = useState<Set<string>>(new Set());

  // ses
  const [soundUrl, setSoundUrl] = useState<string | null>(null);
  const [isLoadingSound, setIsLoadingSound] = useState(false);
  const soundRef = useRef<Audio.Sound | null>(null);

  // intro akışını kontrol etmek için
  const [suppressLetterHint, setSuppressLetterHint] = useState(true); // intro bitene kadar harf ipucu susturulur

  useEffect(() => {
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
      interruptionModeIOS: InterruptionModeIOS.MixWithOthers,
      staysActiveInBackground: false,
    });
    return () => {
      TTS.stop();
      unloadSound();
    };
  }, []);

  // hayvan değişince: intro + ses hazırla
  useEffect(() => {
    TTS.stop();
    setLetterIndex(0);
    setSelectedDots([false, false, false, false, false, false]);
    setScore(0);
    setSessionCompletedLetters(new Set());
    setSuppressLetterHint(true);          // önce intro
    unloadSound();
    runIntroFlow();                       // kelimeyi söyle + sesi hazırla/çal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animalIndex]);

  // harf değişince kısa ipucu (intro bittiyse)
  useEffect(() => {
    if (currentBraille && !suppressLetterHint) {
      TTS.speakQuick(`Letter ${currentLetterChar}. ${currentBraille.audioDescription}`);
    }
    setSelectedDots([false, false, false, false, false, false]);
  }, [currentLetterChar, currentBraille, suppressLetterHint]);

  const unloadSound = async () => {
    try { await soundRef.current?.unloadAsync(); } catch { }
    soundRef.current = null;
  };

  // — Intro akışı: “{kelime} ile başlayalım… önce sesini dinleyelim.” + otomatik ses
  const runIntroFlow = async () => {
    try {
      setIsLoadingSound(true);

      // 1) TTS: speak the word
      TTS.speak(`Let's start with ${wordOriginal}. First, let's listen to its sound.`);

      // 2) sesi getir
      const items = await ApiService.searchAnimalSounds(animal.q, 1);
      const url = items?.[0]?.previewMp3 || null;
      setSoundUrl(url);

      // 3) varsa otomatik çal, yoksa direkt harf ipucuna geç
      if (url) {
        // sesi cache’ten yükle
        const s = await playUrlWithCache(url);
        soundRef.current = s;

        // TTS’nin üstüne binmemesi için çok kısa bir gecikme
        setTimeout(async () => {
          try { await soundRef.current?.replayAsync(); } catch { }
          // intro tamamlandı → harf ipuçlarını aç
          setTimeout(() => setSuppressLetterHint(false), 1200);
        }, 700);
      } else {
        // ses yoksa kısa bekleme sonrası ipuçlarını aç
        setTimeout(() => setSuppressLetterHint(false), 900);
      }
    } catch {
      setSoundUrl(null);
      setTimeout(() => setSuppressLetterHint(false), 900);
    } finally {
      setIsLoadingSound(false);
    }
  };

  const playSound = async () => {
    if (!soundUrl) return;
    try {
      if (!soundRef.current) {
        const s = await playUrlWithCache(soundUrl);
        soundRef.current = s;
        await soundRef.current.playAsync();
      } else {
        await soundRef.current.replayAsync();
      }
    } catch (e) {
      console.log("play error:", e);
    }
  };

  const handleDotPress = async (dotIndex: number) => {
    if (!currentBraille) return;

    const correct = currentBraille.pattern[dotIndex];
    if (!correct) return;

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    const next = [...selectedDots];
    next[dotIndex] = true;
    setSelectedDots(next);

    TTS.speakQuick(`Dot ${dotIndex + 1}`);

    setTimeout(checkIfLetterComplete, 120, next);
  };

  const checkIfLetterComplete = async (arr: boolean[]) => {
    if (!currentBraille) return;

    const done = currentBraille.pattern.every((should, i) => (should ? arr[i] : true));
    if (!done) return;

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    TTS.speakQuick(`${currentLetterChar} complete.`);

    // Harf bazlı puanlama: aynı harf bu oturumda ilk kez tamamlanıyorsa 10 puan ekle
    if (!sessionCompletedLetters.has(currentLetterChar)) {
      setSessionCompletedLetters(prev => new Set(prev).add(currentLetterChar));
      setScore(prev => prev + 10);
      try {
        const isLogged = await ApiService.isLoggedIn();
        if (isLogged) {
          const uid = await ApiService.getCurrentUserId();
          if (uid) {
            await ApiService.addScore(uid, 'alphabet', currentLetterChar, 10);
          }
        }
      } catch { }
    }

    if (letterIndex < letters.length - 1) {
      setLetterIndex((i) => i + 1);
    } else {
      try { /* kelime tamamlandı; ekstra puan kaydı göndermiyoruz */ } catch { }
      TTS.speakQuick(`${wordOriginal} completed. Moving to the next animal.`);
      setTimeout(() => goNextAnimal(), 1200);
    }
  };

  const goPrevAnimal = () => {
    if (animalIndex === 0) {
      TTS.speakQuick("First animal.");
      return;
    }
    setAnimalIndex((i) => i - 1);
  };

  const goNextAnimal = () => {
    if (animalIndex >= ANIMALS.length - 1) {
      TTS.speakQuick("Last animal. Returning to home page.");
      setTimeout(() => navigation.goBack(), 1200);
      return;
    }
    setAnimalIndex((i) => i + 1);
  };

  const goBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={goBack} accessibilityLabel="Go back">
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.title}>Learn Animals</Text>
          <Text style={styles.sub}>{animalIndex + 1} / {ANIMALS.length}</Text>
        </View>

        {/* upper right arrows */}
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={goPrevAnimal} style={styles.navCircle} accessibilityLabel="Previous animal">
            <Text style={styles.navIcon}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={goNextAnimal} style={styles.navCircle} accessibilityLabel="Next animal">
            <Text style={styles.navIcon}>›</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Card */}
      <View style={styles.card}>
        <Text style={styles.word}>{wordOriginal}</Text>
        <Text style={styles.scoreText}>Score: {score}</Text>

        <TouchableOpacity
          onPress={playSound}
          disabled={!soundUrl || isLoadingSound}
          style={[styles.listenBtn, (!soundUrl || isLoadingSound) && { opacity: 0.6 }]}
          accessibilityLabel="Play sound"
        >
          <Text style={styles.listenIcon}>▶️</Text>
          <Text style={styles.listenText}>
            {isLoadingSound ? "Searching sound..." : (soundUrl ? "Play" : "Sound not found")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Braille grid */}
      <View style={styles.sectionTitleWrap}>
        <Text style={styles.sectionTitle}>
          {letters.length ? `Letter ${letterIndex + 1} / ${letters.length}` : "No letters"}
        </Text>
      </View>

      <View style={styles.grid}>
        {/* sol 1,2,3 */}
        <View style={styles.col}>
          {[0, 1, 2].map((i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.dot,
                selectedDots[i] && styles.dotSelected,
                currentBraille?.pattern[i] && styles.dotCorrectBorder,
              ]}
              onPress={() => handleDotPress(i)}
              accessibilityLabel={BRAILLE_POSITIONS[i].label}
            >
              <Text style={styles.dotNum}>{i + 1}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {/* sağ 4,5,6 */}
        <View style={styles.col}>
          {[3, 4, 5].map((i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.dot,
                selectedDots[i] && styles.dotSelected,
                currentBraille?.pattern[i] && styles.dotCorrectBorder,
              ]}
              onPress={() => handleDotPress(i)}
              accessibilityLabel={BRAILLE_POSITIONS[i].label}
            >
              <Text style={styles.dotNum}>{i + 1}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={{ height: 24 }} />
    </SafeAreaView>
  );
}

const DOT = 140;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  header: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.cardBackground,
    borderWidth: 1, borderColor: Colors.borderLight,
  },
  backIcon: { fontSize: 28, fontWeight: "700", color: Colors.textPrimary, lineHeight: 28 },

  headerCenter: { alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700", color: Colors.textPrimary },
  sub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  headerRight: { flexDirection: "row", gap: 8 },

  card: {
    marginHorizontal: 20,
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    alignItems: "center",
  },
  word: { fontSize: 48, fontWeight: "900", color: Colors.primary, letterSpacing: 2 },
  scoreText: { marginTop: 6, fontSize: 14, fontWeight: "700", color: Colors.success },

  listenBtn: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#9EC8F5",
    borderRadius: 12,
  },
  listenIcon: { fontSize: 16 },
  listenText: { fontSize: 16, fontWeight: "700", color: Colors.textWhite },

  navCircle: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.cardBackground,
    borderWidth: 1, borderColor: Colors.borderLight,
  },
  navIcon: { fontSize: 20, fontWeight: "800", color: Colors.textPrimary, lineHeight: 20 },

  sectionTitleWrap: { alignItems: "center", marginTop: 12 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: Colors.textPrimary },

  grid: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "center",
    gap: 80,
  },
  col: { alignItems: "center", gap: 40 },
  dot: {
    width: DOT, height: DOT, borderRadius: DOT / 2,
    backgroundColor: Colors.cardBackground,
    borderWidth: 5, borderColor: Colors.borderLight,
    alignItems: "center", justifyContent: "center",
    elevation: 5,
  },
  dotSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dotCorrectBorder: { borderColor: Colors.success },
  dotNum: { fontSize: 36, fontWeight: "800", color: Colors.textSecondary },
});
