import { expect, test } from 'vitest';
import { daDK } from '../i18n/da-DK';
import { DEFAULT_SETTINGS } from '../state/settings';
import { createMath, createRound, createSpelling } from './challenges';

const many = <T,>(create: () => T) => Array.from({ length: 2000 }, create);

test.each([5, 10, 20] as const)('math up to %i is correct and stays in range', (maxNumber) => {
  for (const q of many(() => createMath({ maxNumber, allowSubtraction: true }, Math.random))) {
    expect(q.answer).toBe(q.operator === '+' ? q.a + q.b : q.a - q.b);
    expect(q.answer).toBeGreaterThan(0);
    expect(Math.max(q.a, q.answer)).toBeLessThanOrEqual(maxNumber);
    expect(q.choices).toContain(q.answer);
    expect(new Set(q.choices).size).toBe(4);
    expect(Math.min(...q.choices)).toBeGreaterThanOrEqual(0);
  }
});

test('subtraction can be turned off', () => {
  const questions = many(() => createMath({ maxNumber: 10, allowSubtraction: false }, Math.random));
  expect(questions.every((q) => q.operator === '+')).toBe(true);
});

test('spelling questions are solvable and fair', () => {
  for (const q of many(() => createSpelling(DEFAULT_SETTINGS.spelling, daDK, Math.random))) {
    expect(q.word.text.length).toBeLessThanOrEqual(3);
    if (q.kind === 'full-word') {
      expect([...q.tiles].sort()).toEqual([...q.word.text].sort());
      expect(q.tiles.join('')).not.toBe(q.word.text);
    } else {
      expect(q.choices).toContain(q.word.text[0]);
      expect(new Set(q.choices).size).toBe(4);
      if (q.answer === 'B') expect(q.choices).not.toContain('P');
    }
  }
});

test('word length and question type follow the settings', () => {
  const long = many(() => createSpelling({ maxWordLength: 5, mode: 'full-word' }, daDK, Math.random));
  expect(long.every((q) => q.kind === 'full-word' && q.word.text.length >= 4 && q.word.text.length <= 5)).toBe(true);
  const short = many(() => createSpelling({ maxWordLength: 3, mode: 'missing-letter' }, daDK, Math.random));
  expect(short.every((q) => q.kind === 'missing-letter' && q.word.text.length <= 3)).toBe(true);
});

test('a round has one question of each subject and avoids recent ones', () => {
  let recent: string[] = [];
  for (let i = 0; i < 500; i++) {
    const round = createRound(DEFAULT_SETTINGS, daDK, recent);
    expect(round.filter((q) => q.kind === 'math')).toHaveLength(1);
    expect(round).toHaveLength(2);
    expect(round.some((q) => recent.includes(q.id))).toBe(false);
    recent = round.map((q) => q.id);
  }
});
