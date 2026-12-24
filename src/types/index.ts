export type LocaleCode = 'da-DK' | 'en-US';
/** In hotbar order. */
export const BLOCK_TYPES = ['grass', 'wood', 'brick', 'glass', 'roof', 'door'] as const;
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

export type SpellingMode = 'missing-letter' | 'full-word';

export interface LearningSettings {
  math: { maxNumber: 5 | 10 | 20; allowSubtraction: boolean };
  spelling: { maxWordLength: 3 | 5; modes: SpellingMode[] };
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
