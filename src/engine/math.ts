import type {
  CompareChallenge,
  MathChallenge,
  MathKind,
  MathSettings,
  MissingNumberChallenge,
  PatternChallenge,
  SequenceChallenge,
  SumChallenge,
} from '../types';
import { between, pick, shuffle, type Random } from './random';

const COUNTING_PICTURES = ['🍎', '⭐', '🍓', '🐥', '🎈', '🌼'];
const PATTERN_PICTURES = ['🔴', '🔵', '🟡', '🟢', '⭐', '🌙', '🍎', '🍌', '🐱', '🐶', '🚗', '🚌'];
/** Which picture comes at each place, over one repeat. */
const PATTERNS = [
  [0, 1],
  [0, 0, 1],
  [0, 1, 1],
  [0, 1, 2],
];

/** Wrong answers stay close to the right one, so the child has to think. Sorted for easy scanning. */
function numberChoices(random: Random, answer: number): number[] {
  const nearby = [-3, -2, -1, 1, 2, 3].map((step) => answer + step).filter((n) => n >= 0);
  return [answer, ...shuffle(random, nearby).slice(0, 3)].sort((x, y) => x - y);
}

function createSum({ maxNumber, allowSubtraction }: MathSettings, random: Random): SumChallenge {
  const isSubtraction = allowSubtraction && random() < 0.45;
  const a = isSubtraction ? between(random, 2, maxNumber) : between(random, 1, maxNumber - 1);
  const b = between(random, 1, isSubtraction ? a - 1 : maxNumber - a);
  const operator = isSubtraction ? '-' : '+';
  const answer = isSubtraction ? a - b : a + b;
  return {
    kind: 'sum',
    id: `${a}${operator}${b}`,
    a,
    b,
    operator,
    answer,
    choices: numberChoices(random, answer),
    picture: pick(random, COUNTING_PICTURES),
  };
}

/** 3 + ? = 7 */
function createMissingNumber({ maxNumber }: MathSettings, random: Random): MissingNumberChallenge {
  const total = between(random, 3, maxNumber);
  const known = between(random, 1, total - 1);
  const answer = total - known;
  return {
    kind: 'missing-number',
    id: `${known}+?=${total}`,
    known,
    total,
    answer,
    choices: numberChoices(random, answer),
    picture: pick(random, COUNTING_PICTURES),
  };
}

/** 2, 4, ?, 8 */
function createSequence({ maxNumber }: MathSettings, random: Random): SequenceChallenge {
  const steps = { 5: [1], 10: [1, 2, -1], 20: [1, 2, 5, -1, -2] }[maxNumber];
  const step = pick(random, steps);
  const span = Math.abs(step) * 3;
  const low = step === 5 ? pick(random, [0, 5]) : between(random, step === 1 ? 1 : 0, maxNumber - span);
  const first = step > 0 ? low : low + span;
  const numbers = [0, 1, 2, 3].map((i) => first + i * step);
  const missing = between(random, 1, 3);
  const answer = numbers[missing]!;
  return {
    kind: 'sequence',
    id: `${numbers.join()}@${missing}`,
    numbers,
    missing,
    answer,
    choices: numberChoices(random, answer),
  };
}

function createCompare({ maxNumber }: MathSettings, random: Random): CompareChallenge {
  const most = between(random, 3, Math.min(maxNumber, 10));
  const fewest = Math.max(1, most - between(random, 1, 3));
  const counts = shuffle(random, [most, fewest]) as [number, number];
  const wantsMost = random() < 0.6;
  return {
    kind: 'compare',
    id: `${counts.join('/')}${wantsMost}`,
    counts,
    wantsMost,
    answer: counts.indexOf(wantsMost ? most : fewest),
    pictures: shuffle(random, COUNTING_PICTURES).slice(0, 2) as [string, string],
  };
}

function createPattern(_settings: MathSettings, random: Random): PatternChallenge {
  const pattern = pick(random, PATTERNS);
  const pictures = shuffle(random, PATTERN_PICTURES).slice(0, 3);
  // At least two whole repeats are shown, so the pattern can be seen.
  const length = pattern.length * 2 + between(random, 0, pattern.length - 1);
  const at = (i: number) => pictures[pattern[i % pattern.length]!]!;
  const shown = Array.from({ length }, (_, i) => at(i));
  return { kind: 'pattern', id: `pattern:${shown.join('')}`, shown, answer: at(length), choices: shuffle(random, pictures) };
}

const CREATORS: { [K in MathKind]: (settings: MathSettings, random: Random) => MathChallenge } = {
  sum: createSum,
  'missing-number': createMissingNumber,
  sequence: createSequence,
  compare: createCompare,
  pattern: createPattern,
};

export const createMath = (kind: MathKind, settings: MathSettings, random: Random): MathChallenge =>
  CREATORS[kind](settings, random);
