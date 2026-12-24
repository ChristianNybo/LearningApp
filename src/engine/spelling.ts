import type { SpellingChallenge, SpellingKind, SpellingSettings, Word } from '../types';
import { pick, shuffle, type Random } from './random';

/** The language-specific material that spelling questions are made from. */
export interface SpellingContent {
  words: Word[];
  /** Letters worth knowing by name. */
  letters: string[];
  /** Groups of letters that sound too alike to be fair alternatives to each other. */
  soundAlikes: string[];
}

const WRONG_CHOICES = 3;

const soundsLike = (a: string, b: string, { soundAlikes }: SpellingContent) =>
  a === b || soundAlikes.some((group) => group.includes(a) && group.includes(b));

function letterChoices(answer: string, content: SpellingContent, random: Random): string[] {
  const wrong = content.letters.filter((letter) => !soundsLike(letter, answer, content));
  return shuffle(random, [answer, ...shuffle(random, wrong).slice(0, WRONG_CHOICES)]);
}

export function createSpelling(
  kind: SpellingKind,
  { maxWordLength }: SpellingSettings,
  content: SpellingContent,
  random: Random,
): SpellingChallenge {
  if (kind === 'find-letter') {
    const answer = pick(random, content.letters);
    return { kind, id: `letter:${answer}`, answer, choices: letterChoices(answer, content, random) };
  }

  const words = content.words.filter(({ text }) => text.length <= maxWordLength && text.length > maxWordLength - 2);
  const word = pick(random, words);
  const id = `word:${word.text}`;
  const first = word.text[0]!;

  if (kind === 'first-letter') return { kind, id, word, answer: first, choices: letterChoices(first, content, random) };

  if (kind === 'first-picture') {
    const wrong: Word[] = [];
    for (const other of shuffle(random, words)) {
      if (wrong.length === WRONG_CHOICES) break;
      if (!soundsLike(other.text[0]!, first, content)) wrong.push(other);
    }
    return { kind, id, letter: first, answer: word, choices: shuffle(random, [word, ...wrong]) };
  }

  let tiles = shuffle(random, [...word.text]);
  // Tiles that already spell the word would give the answer away.
  if (tiles.join('') === word.text) tiles = [...tiles.slice(1), tiles[0]!];
  return { kind, id, word, tiles };
}
