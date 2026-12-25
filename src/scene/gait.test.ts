import { expect, test } from 'vitest';
import { animalOf } from '../blocks/models';
import { BLOCK_TYPES } from '../types';
import { gaitOf, lowestPoint } from './gait';

const animals = BLOCK_TYPES.flatMap((type) => {
  const animal = animalOf(type);
  return animal ? [{ type, animal }] : [];
});
const strides = Array.from({ length: 101 }, (_, i) => i / 100);

test('every animal stands just as it was drawn when it rests', () => {
  for (const { type, animal } of animals) {
    const { legs, arms, lift, roll, twist } = gaitOf(animal, 0, 0);
    const all = [...legs.flatMap(({ angle, raise, reach }) => [angle, raise, reach]), ...arms, lift, roll, twist];
    expect(Math.max(...all.map(Math.abs)), type).toBeLessThan(1e-9);
  }
});

test('some foot always touches the ground, and none goes through it', () => {
  for (const { type, animal } of animals) {
    for (const stride of strides) {
      const { legs, lift } = gaitOf(animal, stride, 1);
      const heights = animal.legs.map((leg, i) => lowestPoint(leg, legs[i]!) + lift);
      if (animal.gait.kind === 'hop') expect(Math.min(...heights), type).toBeGreaterThan(-1e-6);
      else expect(Math.min(...heights), type).toBeCloseTo(0, 6);
    }
  }
});

test('a step ends the way the next one begins', () => {
  for (const { type, animal } of animals) {
    const [first, last] = [gaitOf(animal, 0, 1), gaitOf(animal, 1, 1)];
    first.legs.forEach((leg, i) => {
      expect(leg.angle, type).toBeCloseTo(last.legs[i]!.angle, 6);
      expect(leg.reach, type).toBeCloseTo(last.legs[i]!.reach, 6);
    });
  }
});

test('diagonal legs move together', () => {
  const { legs } = gaitOf(animalOf('zebra')!, 0.2, 1);
  const [backA, backB, frontA, frontB] = legs.map(({ angle }) => angle) as [number, number, number, number];
  expect(backA).toBeCloseTo(frontB);
  expect(backB).toBeCloseTo(frontA);
  expect(backA).toBeCloseTo(-backB);
});

test('the penguin rocks to both sides, and lifts the foot it does not lean on', () => {
  const penguin = animalOf('penguin')!;
  const rolls = strides.map((stride) => gaitOf(penguin, stride, 1).roll);
  expect(Math.max(...rolls)).toBeGreaterThan(0.1);
  expect(Math.min(...rolls)).toBeLessThan(-0.1);
  for (const stride of strides) {
    const { roll, legs } = gaitOf(penguin, stride, 1);
    // A positive roll leans towards -x.
    penguin.legs.forEach(({ side }, i) => expect(legs[i]!.raise > 0).toBe(side * roll > 0));
  }
});

test('the monkey stands on its legs when it walks', () => {
  expect(gaitOf(animalOf('monkey')!, 0.25, 1).lift).toBeGreaterThan(0.2);
});

test('a leg is highest halfway through its swing', () => {
  const zebra = animalOf('zebra')!;
  const raises = strides.map((stride) => gaitOf(zebra, stride, 1).legs[0]!.raise);
  const highest = strides[raises.indexOf(Math.max(...raises))]!;
  expect(gaitOf(zebra, highest, 1).legs[0]!.angle).toBeCloseTo(0, 6);
});
