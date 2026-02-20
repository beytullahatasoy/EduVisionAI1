// Number names in different languages
const NUMBER_NAMES = {
  en: ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Zero', 'Number sign'],
  tr: ['Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı', 'Yedi', 'Sekiz', 'Dokuz', 'Sıfır', 'Sayı işareti']
};

export const getBrailleNumberAudioDescription = (symbol: string, language: 'en' | 'tr'): string => {
  if (symbol === '#') {
    return NUMBER_NAMES[language][10];
  }
  const index = parseInt(symbol);
  if (isNaN(index) || index < 0 || index > 9) {
    return symbol;
  }
  return NUMBER_NAMES[language][index];
};

export const getBrailleNumberDescription = (symbol: string, language: 'en' | 'tr'): string => {
  const patternText = language === 'en' ? 'pattern' : 'deseni';
  const letterMap: { [key: string]: string } = {
    '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E',
    '6': 'F', '7': 'G', '8': 'H', '9': 'I', '0': 'J'
  };
  const letter = letterMap[symbol] || symbol;
  return `${symbol}: ${letter} ${patternText}`;
};

