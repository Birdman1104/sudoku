export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  emptyCells: number;
  description: string;
  accentColor: number;
}

export const DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    emptyCells: 36,
    description: '36 empty cells',
    accentColor: 0x16a34a,
  },
  {
    id: 'medium',
    label: 'Medium',
    emptyCells: 45,
    description: '45 empty cells',
    accentColor: 0x2563eb,
  },
  {
    id: 'hard',
    label: 'Hard',
    emptyCells: 52,
    description: '52 empty cells',
    accentColor: 0xd97706,
  },
  {
    id: 'expert',
    label: 'Expert',
    emptyCells: 58,
    description: '58 empty cells',
    accentColor: 0xdc2626,
  },
];

export interface CellCoord {
  row: number;
  col: number;
}

export interface CellState {
  row: number;
  col: number;
  solution: number;
  value: number;
  prefilled: boolean;
  notes: Set<number>;
  isError: boolean;
}

export interface HintResult {
  row: number;
  col: number;
  value: number;
  technique: string;
  explanation: string;
  highlightUnit: CellCoord[];
}

export type GameStatus = 'playing' | 'won' | 'lost';
