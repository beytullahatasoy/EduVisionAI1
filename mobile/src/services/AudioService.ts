// mobile/src/services/AudioService.ts
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";

// Crypto opsiyonel: varsa kullan, yoksa fallback
let CryptoMod: any;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  CryptoMod = require("expo-crypto");
} catch {
  CryptoMod = null;
}

// Aynı anda birden fazla ses çalınmasını engellemek için
let currentSound: Audio.Sound | null = null;

async function hashName(input: string) {
  if (CryptoMod?.digestStringAsync) {
    return await CryptoMod.digestStringAsync(
      CryptoMod.CryptoDigestAlgorithm.SHA1,
      input
    );
  }
  return encodeURIComponent(input);
}

/**
 * Uzak MP3'ü indirip cache’ten çalar. İndirme başarısız olursa doğrudan URL’den stream eder.
 * Dönen nesne: Audio.Sound (gerekirse kontrol edebilirsin).
 */
export async function playUrlWithCache(url: string) {
  const name = await hashName(url);

  // cacheDirectory yoksa documentDirectory kullan (TS uyarısı için küçük bir cast)
  const baseDir =
    ((FileSystem as any).cacheDirectory ??
      (FileSystem as any).documentDirectory ??
      "") as string;

  // Windows’ta olası çift slash’ı önle
  const root = baseDir.replace(/\/?$/, "/");
  const dest = `${root}snd_${name}.mp3`;

  try {
    // Önce mevcut bir ses varsa durdur/temizle
    if (currentSound) {
      try { await currentSound.unloadAsync(); } catch {}
      currentSound = null;
    }

    // Dosya cache’te var mı?
    const info = await FileSystem.getInfoAsync(dest);
    let uri = dest;

    if (!info.exists) {
      // İndir
      const dl = await FileSystem.downloadAsync(url, dest);
      uri = dl.uri;
    }

    // Çal
    const sound = new Audio.Sound();
    await sound.loadAsync({ uri }, { shouldPlay: true });

    // Biter bitmez belleği boşalt
    sound.setOnPlaybackStatusUpdate((s: any) => {
      if (s?.isLoaded && s.didJustFinish) {
        sound.unloadAsync();
      }
    });

    currentSound = sound;
    return sound;
  } catch {
    // İndirme olmazsa direkt stream dene (fallback)
    const sound = new Audio.Sound();
    await sound.loadAsync({ uri: url }, { shouldPlay: true });
    currentSound = sound;
    return sound;
  }
}
