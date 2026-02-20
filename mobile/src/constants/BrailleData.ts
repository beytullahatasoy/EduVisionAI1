// Braille Alphabet Data Structure
// 2x3 grid: [1,2,3,4,5,6] positions
// true = filled dot, false = empty dot

export interface BrailleLetter {
  letter: string;
  pattern: [boolean, boolean, boolean, boolean, boolean, boolean]; // [1,2,3,4,5,6]
  description: string;
  audioDescription: string;
}

export const BRAILLE_ALPHABET: BrailleLetter[] = [
  {
    letter: 'A',
    pattern: [true, false, false, false, false, false], // Only 1st dot
    description: 'Letter A: Only 1st dot filled',
    audioDescription: 'Only 1st dot'
  },
  {
    letter: 'B',
    pattern: [true, true, false, false, false, false], // 1st and 2nd dots
    description: 'Letter B: 1st and 2nd dots filled',
    audioDescription: '1st and 2nd dots'
  },
  {
    letter: 'C',
    pattern: [true, false, false, true, false, false], // 1st and 4th dots
    description: 'Letter C: 1st and 4th dots filled',
    audioDescription: '1st and 4th dots'
  },
  {
    letter: 'D',
    pattern: [true, false, false, true, true, false], // 1st, 4th, 5th dots
    description: 'Letter D: 1st, 4th, and 5th dots filled',
    audioDescription: '1st, 4th, 5th dots'
  },
  {
    letter: 'E',
    pattern: [true, false, false, false, true, false], // 1st and 5th dots
    description: 'Letter E: 1st and 5th dots filled',
    audioDescription: '1st and 5th dots'
  },
  {
    letter: 'F',
    pattern: [true, true, false, true, false, false], // 1st, 2nd, 4th dots
    description: 'Letter F: 1st, 2nd, and 4th dots filled',
    audioDescription: '1st, 2nd, 4th dots'
  },
  {
    letter: 'G',
    pattern: [true, true, false, true, true, false], // 1st, 2nd, 4th, 5th dots
    description: 'Letter G: 1st, 2nd, 4th, and 5th dots filled',
    audioDescription: '1st, 2nd, 4th, 5th dots'
  },
  {
    letter: 'H',
    pattern: [true, true, false, false, true, false], // 1st, 2nd, 5th dots
    description: 'Letter H: 1st, 2nd, and 5th dots filled',
    audioDescription: '1st, 2nd, 5th dots'
  },
  {
    letter: 'I',
    pattern: [false, true, false, true, false, false], // 2nd and 4th dots
    description: 'Letter I: 2nd and 4th dots filled',
    audioDescription: '2nd and 4th dots'
  },
  {
    letter: 'J',
    pattern: [false, true, false, true, true, false], // 2nd, 4th, 5th dots
    description: 'Letter J: 2nd, 4th, and 5th dots filled',
    audioDescription: '2nd, 4th, 5th dots'
  },
  {
    letter: 'K',
    pattern: [true, false, true, false, false, false],
    description: 'Letter K: 1st and 3rd dots filled',
    audioDescription: '1st and 3rd dots'
  },
  {
    letter: 'L',
    pattern: [true, true, true, false, false, false],
    description: 'Letter L: 1st, 2nd, 3rd dots filled',
    audioDescription: '1st, 2nd, 3rd dots'
  },
  {
    letter: 'M',
    pattern: [true, false, true, true, false, false],
    description: 'Letter M: 1st, 3rd, 4th dots filled',
    audioDescription: '1st, 3rd, 4th dots'
  },
  {
    letter: 'N',
    pattern: [true, false, true, true, true, false],
    description: 'Letter N: 1st, 3rd, 4th, 5th dots filled',
    audioDescription: '1st, 3rd, 4th, 5th dots'
  },
  {
    letter: 'O',
    pattern: [true, false, true, false, true, false],
    description: 'Letter O: 1st, 3rd, 5th dots filled',
    audioDescription: '1st, 3rd, 5th dots'
  },
  {
    letter: 'P',
    pattern: [true, true, true, true, false, false],
    description: 'Letter P: 1st, 2nd, 3rd, 4th dots filled',
    audioDescription: '1st, 2nd, 3rd, 4th dots'
  },
  {
    letter: 'Q',
    pattern: [true, true, true, true, true, false],
    description: 'Letter Q: 1st, 2nd, 3rd, 4th, 5th dots filled',
    audioDescription: '1st, 2nd, 3rd, 4th, 5th dots'
  },
  {
    letter: 'R',
    pattern: [true, true, true, false, true, false],
    description: 'Letter R: 1st, 2nd, 3rd, 5th dots filled',
    audioDescription: '1st, 2nd, 3rd, 5th dots'
  },
  {
    letter: 'S',
    pattern: [false, true, true, true, false, false],
    description: 'Letter S: 2nd, 3rd, 4th dots filled',
    audioDescription: '2nd, 3rd, 4th dots'
  },
  {
    letter: 'T',
    pattern: [false, true, true, true, true, false],
    description: 'Letter T: 2nd, 3rd, 4th, 5th dots filled',
    audioDescription: '2nd, 3rd, 4th, 5th dots'
  },
  {
    letter: 'U',
    pattern: [true, false, true, false, false, true],
    description: 'Letter U: 1st, 3rd, 6th dots filled',
    audioDescription: '1st, 3rd, 6th dots'
  },
  {
    letter: 'V',
    pattern: [true, true, true, false, false, true],
    description: 'Letter V: 1st, 2nd, 3rd, 6th dots filled',
    audioDescription: '1st, 2nd, 3rd, 6th dots'
  },
  {
    letter: 'W',
    pattern: [false, true, false, true, true, true],
    description: 'Letter W: 2nd, 4th, 5th, 6th dots filled',
    audioDescription: '2nd, 4th, 5th, 6th dots'
  },
  {
    letter: 'X',
    pattern: [true, false, true, true, false, true],
    description: 'Letter X: 1st, 3rd, 4th, 6th dots filled',
    audioDescription: '1st, 3rd, 4th, 6th dots'
  },
  {
    letter: 'Y',
    pattern: [true, false, true, true, true, true],
    description: 'Letter Y: 1st, 3rd, 4th, 5th, 6th dots filled',
    audioDescription: '1st, 3rd, 4th, 5th, 6th dots'
  },
  {
    letter: 'Z',
    pattern: [true, false, true, false, true, true],
    description: 'Letter Z: 1st, 3rd, 5th, 6th dots filled',
    audioDescription: '1st, 3rd, 5th, 6th dots'
  }
];

// Braille Grid positions (2x3)
export const BRAILLE_POSITIONS = [
  { id: 1, row: 0, col: 0, label: '1st dot' },
  { id: 2, row: 1, col: 0, label: '2nd dot' },
  { id: 3, row: 2, col: 0, label: '3rd dot' },
  { id: 4, row: 0, col: 1, label: '4th dot' },
  { id: 5, row: 1, col: 1, label: '5th dot' },
  { id: 6, row: 2, col: 1, label: '6th dot' },
];

// Letters by learning level
export const LEARNING_LEVELS = {
  beginner: ['A', 'B', 'C', 'D', 'E'], // First 5 letters
  intermediate: ['F', 'G', 'H', 'I', 'J'], // Next 5 letters
  // advanced: ['K', 'L', 'M', 'N', 'O'], // Continuing...
};

export default BRAILLE_ALPHABET;
