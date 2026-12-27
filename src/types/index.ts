import type { GuideId } from '../blocks/guides';

export const LOCALE_CODES = ['da-DK', 'en-US', 'de-DE'] as const;
export type LocaleCode = (typeof LOCALE_CODES)[number];
/** Saved by name, so existing names must not change. */
export const BLOCK_TYPES = [
  ...(['grass', 'wood', 'brick', 'glass', 'roof', 'door'] as const),
  ...(['red', 'yellow', 'blue', 'pink'] as const),
  ...(['flower', 'leaves', 'log', 'water'] as const),
  ...(['stone', 'gold', 'banner', 'bookshelf'] as const),
  ...(['chocolate', 'candycane', 'cake', 'sprinkles'] as const),
  ...(['rainbow', 'star', 'lamp', 'diamond'] as const),
  ...(['road', 'pavement', 'woodfloor', 'checkerfloor'] as const),
  ...(['woodfence', 'whitefence', 'hedge', 'gate'] as const),
  ...(['bars', 'bardoor', 'rock', 'hay', 'sand', 'snow', 'jungle', 'pawsign'] as const),
  ...(['elephant', 'giraffe', 'lion', 'zebra', 'monkey', 'penguin', 'cow', 'pig'] as const),
  ...(['rabbit', 'cat', 'chicken', 'sheep', 'crocodile', 'bear'] as const),
  ...(['ice', 'snowblock', 'mud', 'moss', 'sandstone', 'lava', 'cactus', 'mushroom'] as const),
  ...(['copper', 'silver', 'solidgold'] as const),
  ...(['woodstairs', 'stonestairs', 'roofslope', 'redslope'] as const),
  ...(['woodstairsouter', 'woodstairsinner', 'stonestairsouter', 'stonestairsinner'] as const),
  ...(['roofslopeouter', 'roofslopeinner', 'redslopeouter', 'redslopeinner'] as const),
  ...(['trex', 'triceratops', 'stegosaurus', 'longneck'] as const),
  ...(['trexegg', 'triceratopsegg', 'stegosaurusegg', 'longneckegg'] as const),
  ...(['babytrex', 'babytriceratops', 'babystegosaurus', 'babylongneck'] as const),
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];
/** Quarter turns to the left. 0 rises towards -z, 1 towards -x, 2 towards +z and 3 towards +x. */
export type Turn = 0 | 1 | 2 | 3;
/** A block type, with its turn if it has one. Read it with the helpers in `blocks/placed`. */
export type PlacedBlock = BlockType | `${BlockType}:${number}`;
export type InteractionMode = 'build' | 'break';

/** Integer grid cell. Floor tiles lie on the ground and have y = -1. Any other block fills the unit cube from (x, y, z) to (x+1, y+1, z+1). */
export interface Coordinates {
  x: number;
  y: number;
  z: number;
}

/** Placed blocks keyed by "x,y,z". */
export type BlockMap = Record<string, PlacedBlock>;

/** One of the child's worlds. */
export interface Build {
  /** Also the number shown on its picture. */
  id: number;
  blocks: BlockMap;
  /** The model that is being built here. Gone once it is finished. */
  guide?: GuideId;
}

/** The build on each plot of the town, by id, or null for an empty plot. */
export type Town = (number | null)[];

export const MATH_KINDS = ['sum', 'missing-number', 'sequence', 'compare', 'pattern'] as const;
export type MathKind = (typeof MATH_KINDS)[number];

/** Easiest first. */
export const SPELLING_KINDS = ['find-letter', 'first-picture', 'first-letter', 'full-word'] as const;
export type SpellingKind = (typeof SPELLING_KINDS)[number];

export interface MathSettings {
  maxNumber: 5 | 10 | 20;
  allowSubtraction: boolean;
  /** Kinds of question to ask. Never empty. */
  kinds: MathKind[];
}

export interface SpellingSettings {
  /** 3 means words of 2-3 letters, 5 means words of 4-5 letters. */
  maxWordLength: 3 | 5;
  /** Kinds of question to ask. Never empty. */
  kinds: SpellingKind[];
}

export interface LearningSettings {
  math: MathSettings;
  spelling: SpellingSettings;
}

export type WalkPadSide = 'left' | 'right';

export interface GameSettings extends LearningSettings {
  /** Language of the interface, the voice and the spelling words. */
  locale: LocaleCode;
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
  /** Identifies the content, so the same number or word is not asked again too soon. */
  id: string;
}

export interface SumChallenge extends ChallengeBase {
  kind: 'sum';
  a: number;
  b: number;
  operator: '+' | '-';
  answer: number;
  choices: number[];
  picture: string;
}

export interface MissingNumberChallenge extends ChallengeBase {
  kind: 'missing-number';
  known: number;
  total: number;
  answer: number;
  choices: number[];
  picture: string;
}

export interface SequenceChallenge extends ChallengeBase {
  kind: 'sequence';
  numbers: number[];
  /** Position of the hidden number. */
  missing: number;
  answer: number;
  choices: number[];
}

export interface CompareChallenge extends ChallengeBase {
  kind: 'compare';
  counts: [number, number];
  wantsMost: boolean;
  /** Position of the right group. */
  answer: number;
  pictures: [string, string];
}

export interface PatternChallenge extends ChallengeBase {
  kind: 'pattern';
  shown: string[];
  answer: string;
  choices: string[];
}

export type MathChallenge =
  | SumChallenge
  | MissingNumberChallenge
  | SequenceChallenge
  | CompareChallenge
  | PatternChallenge;

export interface FindLetterChallenge extends ChallengeBase {
  kind: 'find-letter';
  answer: string;
  choices: string[];
}

export interface FirstPictureChallenge extends ChallengeBase {
  kind: 'first-picture';
  letter: string;
  answer: Word;
  choices: Word[];
}

export interface FirstLetterChallenge extends ChallengeBase {
  kind: 'first-letter';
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

export type SpellingChallenge = FindLetterChallenge | FirstPictureChallenge | FirstLetterChallenge | FullWordChallenge;

export type Challenge = MathChallenge | SpellingChallenge;
