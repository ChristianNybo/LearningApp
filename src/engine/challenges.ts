import type {
  Challenge,
  FullWordChallenge,
  LearningSettings,
  MathChallenge,
  MissingLetterChallenge,
  Word,
} from '../types';

export const REWARD_BLOCKS = 8;

/** The parent settings panel in Milestone 3 will make these adjustable. */
export const DEFAULT_SETTINGS: LearningSettings = {
  math: { maxNumber: 10, allowSubtraction: true },
  spelling: { maxWordLength: 3, modes: ['missing-letter', 'full-word'] },
};

/** The language-specific material that spelling questions are made from. */
export interface SpellingContent {
  words: Word[];
  letters: string[];
  soundAlikes: string[];
}

type Random = () => number;

const CHOICE_COUNT = 4;
const COUNTING_PICTURES = ['🍎', '⭐', '🍓', '🐥', '🎈', '🌼'];

const between = (random: Random, min: number, max: number) => min + Math.floor(random() * (max - min + 1));
const pick = <T,>(random: Random, items: readonly T[]): T => items[between(random, 0, items.length - 1)]!;

function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = between(random, 0, i);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

export function createMath({ maxNumber, allowSubtraction }: LearningSettings['math'], random: Random): MathChallenge {
  const isSubtraction = allowSubtraction && random() < 0.4;
  let a: number;
  let b: number;
  if (isSubtraction) {
    a = between(random, 2, maxNumber);
    b = between(random, 1, a - 1);
  } else {
    a = between(random, 1, maxNumber - 1);
    b = between(random, 1, maxNumber - a);
  }
  const operator = isSubtraction ? '-' : '+';
  const answer = isSubtraction ? a - b : a + b;

  // Wrong answers stay close to the right one, so the child has to count.
  const nearby = [-3, -2, -1, 1, 2, 3].map((step) => answer + step).filter((n) => n >= 0);
  const wrong = shuffle(random, nearby).slice(0, CHOICE_COUNT - 1);
  return {
    kind: 'math',
    id: `math:${a}${operator}${b}`,
    a,
    b,
    operator,
    answer,
    // In number order, which is easier for children to scan.
    choices: [answer, ...wrong].sort((x, y) => x - y),
    picture: pick(random, COUNTING_PICTURES),
  };
}

function createMissingLetter(word: Word, content: SpellingContent, random: Random): MissingLetterChallenge {
  const answer = word.text[0]!;
  const tooSimilar = content.soundAlikes.filter((group) => group.includes(answer)).join('');
  const wrong = content.letters.filter((letter) => letter !== answer && !tooSimilar.includes(letter));
  return {
    kind: 'missing-letter',
    id: `spelling:${word.text}`,
    word,
    answer,
    choices: shuffle(random, [answer, ...shuffle(random, wrong).slice(0, CHOICE_COUNT - 1)]),
  };
}

function createFullWord(word: Word, random: Random): FullWordChallenge {
  let tiles = shuffle(random, [...word.text]);
  // Tiles that already spell the word would give the answer away.
  if (tiles.join('') === word.text) tiles = [...tiles.slice(1), tiles[0]!];
  return { kind: 'full-word', id: `spelling:${word.text}`, word, tiles };
}

export function createSpelling(
  { maxWordLength, modes }: LearningSettings['spelling'],
  content: SpellingContent,
  random: Random,
): MissingLetterChallenge | FullWordChallenge {
  const word = pick(
    random,
    content.words.filter(({ text }) => text.length <= maxWordLength),
  );
  return pick(random, modes) === 'full-word'
    ? createFullWord(word, random)
    : createMissingLetter(word, content, random);
}

function avoiding<T extends Challenge>(recentIds: readonly string[], create: () => T): T {
  let challenge = create();
  for (let i = 0; i < 20 && recentIds.includes(challenge.id); i++) challenge = create();
  return challenge;
}

/** One round is a math question and a spelling question, in random order. */
export function createRound(
  settings: LearningSettings,
  content: SpellingContent,
  recentIds: readonly string[] = [],
  random: Random = Math.random,
): Challenge[] {
  return shuffle<Challenge>(random, [
    avoiding(recentIds, () => createMath(settings.math, random)),
    avoiding(recentIds, () => createSpelling(settings.spelling, content, random)),
  ]);
}
