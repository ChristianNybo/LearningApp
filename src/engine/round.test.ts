import { describe, expect, test } from 'vitest';
import { LOCALES } from '../i18n';
import { daDK, type Strings } from '../i18n/da-DK';
import { DEFAULT_SETTINGS } from '../state/settings';
import { MATH_KINDS, SPELLING_KINDS, type Challenge, type MathChallenge, type SpellingChallenge } from '../types';
import { createMath } from './math';
import { createRound } from './round';
import { createSpelling } from './spelling';

const many = <T,>(create: () => T) => Array.from({ length: 1500 }, create);
type Kind<C, K> = Extract<C, { kind: K }>;
const math = <K extends MathChallenge['kind']>(kind: K, maxNumber: 5 | 10 | 20, allowSubtraction = true) =>
  many(() => createMath(kind, { ...DEFAULT_SETTINGS.math, maxNumber, allowSubtraction }, Math.random)) as Kind<MathChallenge, K>[];
const spelling = <K extends SpellingChallenge['kind']>(kind: K, maxWordLength: 3 | 5 = 3, content: Strings = daDK) =>
  many(() => createSpelling(kind, { ...DEFAULT_SETTINGS.spelling, maxWordLength }, content, Math.random)) as Kind<SpellingChallenge, K>[];

function expectFairNumbers({ answer, choices }: { answer: number; choices: number[] }) {
  expect(choices).toContain(answer);
  expect(new Set(choices).size).toBe(4);
  expect(Math.min(...choices)).toBeGreaterThanOrEqual(0);
}

test.each([5, 10, 20] as const)('number questions up to %i are correct and stay in range', (max) => {
  for (const q of math('sum', max)) {
    expect(q.answer).toBe(q.operator === '+' ? q.a + q.b : q.a - q.b);
    expect(q.answer).toBeGreaterThan(0);
    expect(Math.max(q.a, q.answer)).toBeLessThanOrEqual(max);
    expectFairNumbers(q);
  }
  for (const q of math('missing-number', max)) {
    expect(q.known + q.answer).toBe(q.total);
    expect(q.answer).toBeGreaterThan(0);
    expect(q.total).toBeLessThanOrEqual(max);
    expectFairNumbers(q);
  }
  for (const q of math('sequence', max)) {
    const step = q.numbers[1]! - q.numbers[0]!;
    expect(q.numbers.every((n, i) => n === q.numbers[0]! + i * step && n >= 0 && n <= max)).toBe(true);
    expect(q.numbers[q.missing]).toBe(q.answer);
    expect(q.missing).toBeGreaterThan(0);
    expectFairNumbers(q);
  }
  for (const q of math('compare', max)) {
    const [a, b] = q.counts;
    expect(a).not.toBe(b);
    expect(Math.min(a, b)).toBeGreaterThan(0);
    expect(q.counts[q.answer]).toBe(q.wantsMost ? Math.max(a, b) : Math.min(a, b));
  }
});

test('subtraction can be turned off', () => {
  expect(math('sum', 10, false).every((q) => q.operator === '+')).toBe(true);
});

test('patterns continue the way they started', () => {
  for (const { shown, answer, choices } of math('pattern', 10)) {
    const all = [...shown, answer];
    const repeats = [2, 3].some((size) => shown.length >= size * 2 && all.every((p, i) => p === all[i % size]));
    expect(repeats).toBe(true);
    expect(choices).toContain(answer);
    expect(new Set(choices).size).toBe(3);
  }
});

describe.each(Object.entries(LOCALES))('spelling in %s', (_locale, content) => {
  test('letter questions never offer letters that sound alike', () => {
    for (const q of [...spelling('find-letter', 3, content), ...spelling('first-letter', 3, content), ...spelling('first-letter', 5, content)]) {
      expect(q.choices).toContain(q.answer);
      expect(new Set(q.choices).size).toBe(4);
      for (const group of content.soundAlikes.filter((g) => g.includes(q.answer))) {
        expect(q.choices.filter((letter) => group.includes(letter))).toEqual([q.answer]);
      }
    }
  });

  test.each([3, 5] as const)('only one picture starts with the letter, for words up to %i', (length) => {
    for (const q of spelling('first-picture', length, content)) {
      expect(q.choices).toHaveLength(4);
      expect(q.choices.filter(({ text }) => text[0] === q.letter)).toEqual([q.answer]);
    }
  });

  test('words follow the chosen length and can be spelled from the tiles', () => {
    for (const [length, min] of [[3, 2], [5, 4]] as const) {
      for (const q of spelling('full-word', length, content)) {
        expect(q.word.text.length).toBeGreaterThanOrEqual(min);
        expect(q.word.text.length).toBeLessThanOrEqual(length);
        expect([...q.tiles].sort()).toEqual([...q.word.text].sort());
        expect(q.tiles.join('')).not.toBe(q.word.text);
      }
    }
  });

  test('words start with known letters, and never repeat a word or picture', () => {
    const { words, letters } = content;
    expect(words.filter(({ text }) => !letters.includes(text[0]!) || text !== text.toUpperCase())).toEqual([]);
    expect(new Set(words.map(({ text }) => text)).size).toBe(words.length);
    expect(new Set(words.map(({ picture }) => picture)).size).toBe(words.length);
  });
});

test('rounds mix subjects, avoid repeats and change kind each time', () => {
  let recent: Challenge[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 800; i++) {
    const round = createRound(DEFAULT_SETTINGS, daDK, recent);
    expect(round).toHaveLength(2);
    expect(round.filter(({ kind }) => (MATH_KINDS as readonly string[]).includes(kind))).toHaveLength(1);
    expect(round.some(({ id }) => recent.some((old) => old.id === id))).toBe(false);
    expect(round.some(({ kind }) => recent.slice(-2).some((old) => old.kind === kind))).toBe(false);
    round.forEach(({ kind }) => seen.add(kind));
    recent = [...recent, ...round].slice(-6);
  }
  expect(seen.size).toBe(MATH_KINDS.length + SPELLING_KINDS.length);
});

test('only the kinds that are turned on are asked', () => {
  const settings = {
    math: { ...DEFAULT_SETTINGS.math, kinds: ['pattern' as const] },
    spelling: { ...DEFAULT_SETTINGS.spelling, kinds: ['find-letter' as const] },
  };
  const round = createRound(settings, daDK, createRound(settings, daDK));
  expect(round.map(({ kind }) => kind).sort()).toEqual(['find-letter', 'pattern']);
});
