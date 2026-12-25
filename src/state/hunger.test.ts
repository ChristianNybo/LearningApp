import { expect, test } from 'vitest';
import { ANIMAL_TYPES, FOODS } from '../blocks/food';
import { traitsOf } from '../blocks/catalog';
import { BLOCK_TYPES } from '../types';
import { createHunger, MAX_HUNGRY, MIN_AMOUNT, type Animal } from './hunger';

const animals: Animal[] = ANIMAL_TYPES.slice(0, 6).map((type, i) => ({ key: `${i},0,0`, type }));
const MINUTE = 60_000;

test('every animal has something to eat, and nothing else has', () => {
  expect(BLOCK_TYPES.filter((type) => traitsOf(type).isAnimal).sort()).toEqual(Object.keys(FOODS).sort());
});

test('animals get hungry one by one, and never more than three', () => {
  const store = createHunger();
  const counts: number[] = [];
  for (let now = 0; now < 20 * MINUTE; now += 1000) {
    store.getState().tick(animals, 10, now);
    counts.push(store.getState().hungry.length);
  }
  expect(counts[0]).toBe(0);
  expect(Math.max(...counts)).toBe(MAX_HUNGRY);
  expect(counts.every((count, i) => i === 0 || count - counts[i - 1]! <= 1)).toBe(true);
  expect(new Set(store.getState().hungry.map(({ key }) => key)).size).toBe(MAX_HUNGRY);
});

test.each([5, 10, 20])('amounts go from two up to %i, and never repeat at once', (max) => {
  const store = createHunger();
  const amounts: number[] = [];
  for (let now = 0; now < 1000 * MINUTE; now += MINUTE / 2) {
    store.getState().tick(animals, max, now);
    const next = store.getState().hungry[0];
    if (!next) continue;
    amounts.push(next.amount);
    store.getState().feed(next.key);
    store.getState().finish(now);
    store.getState().close();
  }
  expect(Math.min(...amounts)).toBe(MIN_AMOUNT);
  expect(Math.max(...amounts)).toBe(max);
  expect(amounts.every((amount, i) => amount !== amounts[i - 1])).toBe(true);
});

test('a fed animal is full for a while, and animals that are gone are not hungry', () => {
  const store = createHunger();
  const [only] = animals;
  store.getState().tick([only!], 5, MINUTE);
  expect(store.getState().feed('9,0,9')).toBe(false);
  expect(store.getState().feed(only!.key)).toBe(true);
  store.getState().finish(MINUTE);
  store.getState().close();
  expect(store.getState().hungry).toEqual([]);
  store.getState().tick([only!], 5, 2 * MINUTE);
  expect(store.getState().hungry).toEqual([]);
  store.getState().tick([only!], 5, 4 * MINUTE);
  expect(store.getState().hungry).toHaveLength(1);
  store.getState().keep([]);
  expect(store.getState().hungry).toEqual([]);
});
