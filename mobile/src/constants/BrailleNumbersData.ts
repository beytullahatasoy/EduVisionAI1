export interface BrailleNumberItem {
  symbol: string; // '1'..'9', '0' or '#'
  pattern: boolean[]; // 6 dots - true = filled
  description: string; // Screen description
  audioDescription: string; // Short audio description
}

// Same patterns as A-J letters: 1..9,0 correspond to A..J
const A = [true, false, false, false, false, false]; // 1
const B = [true, true, false, false, false, false]; // 2
const C = [true, false, false, true, false, false]; // 3
const D = [true, false, false, true, true, false]; // 4
const E = [true, false, false, false, true, false]; // 5
const F = [true, true, false, true, false, false]; // 6
const G = [true, true, false, true, true, false]; // 7
const H = [true, true, false, false, true, false]; // 8
const I = [false, true, false, true, false, false]; // 9
const J = [false, true, false, true, true, false]; // 0

// Number sign (⠼): dots 3-4-5-6
const NUMBER_SIGN = [false, false, true, true, true, true];

export const BRAILLE_NUMBERS: BrailleNumberItem[] = [
  { symbol: '1', pattern: A, description: '1: Pattern A', audioDescription: 'One' },
  { symbol: '2', pattern: B, description: '2: Pattern B', audioDescription: 'Two' },
  { symbol: '3', pattern: C, description: '3: Pattern C', audioDescription: 'Three' },
  { symbol: '4', pattern: D, description: '4: Pattern D', audioDescription: 'Four' },
  { symbol: '5', pattern: E, description: '5: Pattern E', audioDescription: 'Five' },
  { symbol: '6', pattern: F, description: '6: Pattern F', audioDescription: 'Six' },
  { symbol: '7', pattern: G, description: '7: Pattern G', audioDescription: 'Seven' },
  { symbol: '8', pattern: H, description: '8: Pattern H', audioDescription: 'Eight' },
  { symbol: '9', pattern: I, description: '9: Pattern I', audioDescription: 'Nine' },
  { symbol: '0', pattern: J, description: '0: Pattern J', audioDescription: 'Zero' },
  { symbol: '#', pattern: NUMBER_SIGN, description: '#: Number sign', audioDescription: 'Number sign' },
];

export const BRAILLE_POSITIONS = [
  { label: 'First dot', index: 0 },
  { label: 'Second dot', index: 1 },
  { label: 'Third dot', index: 2 },
  { label: 'Fourth dot', index: 3 },
  { label: 'Fifth dot', index: 4 },
  { label: 'Sixth dot', index: 5 },
];


