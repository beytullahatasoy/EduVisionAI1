import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TTSOptions {
  language?: string;
  pitch?: number;
  rate?: number;
}

export class TTSService {
  private static instance: TTSService;
  private isSpeaking = false;
  private speechRate = 1.0; // Varsayılan ses hızı
  private currentLanguage: 'en' | 'tr' = 'en'; // Default: English

  static getInstance(): TTSService {
    if (!TTSService.instance) {
      TTSService.instance = new TTSService();
      TTSService.instance.loadLanguage();
    }
    return TTSService.instance;
  }

  /**
   * Dil ayarını yükle
   */
  private async loadLanguage(): Promise<void> {
    try {
      const savedLanguage = await AsyncStorage.getItem('app_language');
      if (savedLanguage && (savedLanguage === 'en' || savedLanguage === 'tr')) {
        this.currentLanguage = savedLanguage as 'en' | 'tr';
      }
    } catch (error) {
      console.log('Error loading language:', error);
    }
  }

  /**
   * Dil ayarını güncelle
   */
  async setLanguage(lang: 'en' | 'tr'): Promise<void> {
    this.currentLanguage = lang;
  }

  /**
   * Mevcut dili al
   */
  getLanguage(): 'en' | 'tr' {
    return this.currentLanguage;
  }

  /**
   * Dile göre TTS dil kodunu al
   */
  private getLanguageCode(): string {
    return this.currentLanguage === 'tr' ? 'tr-TR' : 'en-US';
  }

  /**
   * Ses hızını ayarla
   */
  setSpeechRate(rate: number): void {
    this.speechRate = Math.max(0.1, Math.min(2.0, rate)); // 0.1 - 2.0 arası sınırla
  }

  /**
   * Mevcut ses hızını al
   */
  getSpeechRate(): number {
    return this.speechRate;
  }

  /**
   * Kullanıcı bazlı ses hızını yükle
   */
  async loadUserSpeechRate(): Promise<void> {
    try {
      // ApiService'i import et (circular import'u önlemek için)
      const ApiService = (await import('./ApiService')).default;
      
      const isLoggedIn = await ApiService.isLoggedIn();
      
      if (isLoggedIn) {
        // Kullanıcı giriş yapmışsa DB'den ses hızını al
        const userId = await ApiService.getCurrentUserId();
        if (userId) {
          const profile = await ApiService.getProfile(userId);
          if (profile && profile.speech_rate) {
            this.setSpeechRate(profile.speech_rate);
            return;
          }
        }
      }
      
      // Kullanıcı giriş yapmamışsa veya DB'de hız yoksa local storage'dan al
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const savedSpeed = await AsyncStorage.getItem('speech_speed');
      if (savedSpeed) {
        const speed = parseFloat(savedSpeed);
        this.setSpeechRate(speed);
      }
    } catch (error) {
      console.log('Ses hızı yüklenirken hata:', error);
      // Hata durumunda varsayılan hızı kullan
      this.setSpeechRate(0.5);
    }
  }

  /**
   * Metni sesli olarak oku - Dile göre otomatik dil seçimi
   */
  async speak(text: string, options?: TTSOptions): Promise<void> {
    try {
      // Dil ayarını yükle (eğer değişmişse)
      await this.loadLanguage();
      
      // Önceki konuşmayı hemen durdur ve bekle
      if (this.isSpeaking) {
        Speech.stop();
        // Kısa bekleme - önceki ses tamamen durması için
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      this.isSpeaking = true;

      const speechOptions: Speech.SpeechOptions = {
        language: options?.language || this.getLanguageCode(), // Seçili dile göre
        pitch: options?.pitch || 1.0,
        rate: options?.rate || this.speechRate, // Kullanıcı ayarlı hız
        onDone: () => {
          this.isSpeaking = false;
        },
        onError: () => {
          this.isSpeaking = false;
        }
      };

      return new Promise((resolve) => {
        Speech.speak(text, {
          ...speechOptions,
          onDone: () => {
            this.isSpeaking = false;
            resolve();
          },
          onError: () => {
            this.isSpeaking = false;
            resolve();
          }
        });
      });

    } catch (error) {
      console.error('TTS Hatası:', error);
      this.isSpeaking = false;
    }
  }

  /**
   * Konuşmayı durdur
   */
  stop(): void {
    Speech.stop();
    this.isSpeaking = false;
  }

  /**
   * Konuşma durumu
   */
  getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  /**
   * Çok hızlı geri bildirim - senkronize
   */
  async speakQuick(text: string, options?: TTSOptions): Promise<void> {
    try {
      // Dil ayarını yükle (eğer değişmişse)
      await this.loadLanguage();
      
      // Önceki konuşmayı hemen durdur
      Speech.stop();
      this.isSpeaking = false;
      
      // Minimal bekleme
      await new Promise(resolve => setTimeout(resolve, 30));

      this.isSpeaking = true;

      return new Promise((resolve) => {
        Speech.speak(text, {
          language: options?.language || this.getLanguageCode(), // Seçili dile göre
          pitch: options?.pitch || 1.0, // Normal ton
          rate: options?.rate || (this.speechRate * 1.2), // Kullanıcı hızının %20 fazlası - hızlı geri bildirim
          onDone: () => {
            this.isSpeaking = false;
            resolve();
          },
          onError: () => {
            this.isSpeaking = false;
            resolve();
          }
        });
      });

    } catch (error) {
      console.error('TTS Quick Hatası:', error);
      this.isSpeaking = false;
    }
  }

  /**
   * Braille öğretimi için özel sesli yönlendirme
   */
  async speakBrailleInstruction(dotNumber: number): Promise<void> {
    await this.loadLanguage();
    
    const instructions = {
      tr: {
        1: 'Sol üst nokta. Birinci nokta.',
        2: 'Sol orta nokta. İkinci nokta.',
        3: 'Sol alt nokta. Üçüncü nokta.',
        4: 'Sağ üst nokta. Dördüncü nokta.',
        5: 'Sağ orta nokta. Beşinci nokta.',
        6: 'Sağ alt nokta. Altıncı nokta.'
      },
      en: {
        1: 'Top left dot. First dot.',
        2: 'Middle left dot. Second dot.',
        3: 'Bottom left dot. Third dot.',
        4: 'Top right dot. Fourth dot.',
        5: 'Middle right dot. Fifth dot.',
        6: 'Bottom right dot. Sixth dot.'
      }
    };

    const langInstructions = instructions[this.currentLanguage];
    const instruction = langInstructions[dotNumber as keyof typeof langInstructions];
    if (instruction) {
      await this.speak(instruction);
    }
  }

  /**
   * Hoş geldin mesajı - Dile göre
   */
  async speakWelcome(): Promise<void> {
    await this.loadLanguage();
    
    const welcomeMessages = {
      tr: 'Uygulamamıza hoş geldiniz. Bu uygulama görme engelli ve işitme engelli bireyler için alfabe öğretimi sunar. Lütfen engel durumunuzu seçin. Görme engelli bireylerimiz ekranın alt kısmına dokunabilirler.',
      en: 'Welcome to our application. This application provides alphabet education for visually impaired and hearing impaired individuals. Please select your disability status. Visually impaired individuals can touch the bottom of the screen.'
    };

    await this.speak(welcomeMessages[this.currentLanguage]);
  }
}

export default TTSService.getInstance();
