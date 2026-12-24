export type LocaleCode = 'da-DK' | 'en-US';
/** Saved by name, so existing names must not change. */
export const BLOCK_TYPES = [
  ...(['grass', 'wood', 'brick', 'glass', 'roof', 'door'] as const),
  ...(['red', 'yellow', 'blue', 'pink'] as const),
  ...(['flower', 'leaves', 'log', 'water'] as const),
  ...(['stone', 'gold', 'banner', 'bookshelf'] as const),
  ...(['chocolate', 'candycane', 'cake', 'sprinkles'] as const),
  ...(['rainbow', 'star', 'lamp', 'diamond'] as const),
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];
export type InteractionMode = 'build' | 'break';

/** Integer grid cell. The block fills the unit cube from (x, y, z) to (x+1, y+1, z+1). */
export interface Coordinates {
  x: number;
  y: number;
  z: number;
}

/** Placed blocks keyed by "x,y,z". */
export type BlockMap = Record<string, BlockType>;

/** One of the child's worlds. */
export interface Build {
  /** Also the number shown on its picture. */
  id: number;
  blocks: BlockMap;
}

export type SpellingMode = 'missing-letter' | 'full-word' | 'mixed';

export interface LearningSettings {
  math: { maxNumber: 5 | 10 | 20; allowSubtraction: boolean };
  /** 3 means words of 2-3 letters, 5 means words of 4-5 letters. */
  spelling: { maxWordLength: 3 | 5; mode: SpellingMode };
}

export type WalkPadSide = 'left' | 'right';

export interface GameSettings extends LearningSettings {
  /** Unlimited blocks: building spends nothing and breaking refunds nothing. */
  creativeMode: boolean;
  /** Thumb that walks. The walking mode button sits on the other side. */
  walkPad: WalkPadSide;
}

export interface Word {
  /** Upper case, as shown on the letter tiles. */
  text: string;
  picture: string;
}

interface ChallengeBase {
  /** Identifies the question, so the same one is not asked twice in a row. */
  id: string;
}

export interface MathChallenge extends ChallengeBase {
  kind: 'math';
  a: number;
  b: number;
  operator: '+' | '-';
  answer: number;
  choices: number[];
  picture: string;
}

export interface MissingLetterChallenge extends ChallengeBase {
  kind: 'missing-letter';
  word: Word;
  answer: string;
  choices: string[];
}

export interface FullWordChallenge extends ChallengeBase {
  kind: 'full-word';
  word: Word;
  /** The letters of the word in mixed order. */
  tiles: string[];
}

export type Challenge = MathChallenge | MissingLetterChallenge | FullWordChallenge;
