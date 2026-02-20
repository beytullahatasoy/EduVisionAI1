// EduVisionAI - Ortak Renk Sistemi
export const Colors = {
  // Ana Renkler
  primary: '#3498DB',      // Ana mavi
  secondary: '#2ECC71',    // Yeşil
  accent: '#E74C3C',       // Kırmızı vurgu
  warning: '#F39C12',      // Turuncu
  
  // Arka Plan Renkleri
  background: '#F0F4F8',   // Ana arkaplan (açık mavi-gri)
  cardBackground: '#FFFFFF', // Kart arkaplanları
  surface: '#FAFBFC',      // Yüzey rengi
  
  // Text Renkleri
  textPrimary: '#2C3E50',  // Ana metin
  textSecondary: '#5D6D7E', // İkincil metin
  textMuted: '#7F8C8D',    // Soluk metin
  textLight: '#BDC3C7',    // Açık metin
  textWhite: '#FFFFFF',    // Beyaz metin
  
  // Border ve Gölge
  border: '#E1E8ED',       // Ana border
  borderLight: '#F1F3F4',  // Açık border
  shadow: '#000000',       // Gölge
  
  // Durum Renkleri
  success: '#27AE60',      // Başarı
  error: '#E74C3C',        // Hata
  info: '#3498DB',         // Bilgi
  
  // Braille Özel Renkleri
  braille: {
    active: '#2980B9',     // Aktif Braille noktası
    inactive: '#BDC3C7',   // Pasif Braille noktası
    background: '#ECF0F1', // Braille grid arkaplanı
  },
  
  // Kategori Renkleri
  alphabet: {
    primary: '#3498DB',    // Alfabe ana rengi
    light: '#EBF3FD',     // Alfabe açık rengi
    border: '#BBDEFB',    // Alfabe border
  },
  
  numbers: {
    primary: '#27AE60',    // Sayılar ana rengi
    light: '#E8F5E8',     // Sayılar açık rengi
    border: '#C8E6C9',    // Sayılar border
  },
  
  practice: {
    primary: '#9B59B6',    // Tekrar ana rengi
    light: '#F4ECF7',     // Tekrar açık rengi
    border: '#D1C4E9',    // Tekrar border
  },
  
  // Gradient Renkleri
  gradients: {
    primary: ['#3498DB', '#5DADE2'],
    secondary: ['#2ECC71', '#58D68D'],
    accent: ['#E74C3C', '#EC7063'],
    alphabet: ['#3498DB', '#AED6F1'],
    numbers: ['#27AE60', '#82E0AA'],
    practice: ['#9B59B6', '#D2B4DE'],
  },
  
  // Opacity Değerleri
  opacity: {
    low: 0.1,
    medium: 0.3,
    high: 0.7,
    full: 1.0,
  },
} as const;

// Renk Utility Fonksiyonları
export const ColorUtils = {
  // Hex rengi rgba'ya çevir
  hexToRgba: (hex: string, opacity: number): string => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  },
  
  // Kategori rengini al
  getCategoryColor: (category: 'alphabet' | 'numbers' | 'practice') => {
    return Colors[category];
  },
  
  // Gölge rengi oluştur
  getShadowColor: (color: string, opacity: number = 0.2) => {
    return ColorUtils.hexToRgba(color, opacity);
  },
};

export default Colors;
