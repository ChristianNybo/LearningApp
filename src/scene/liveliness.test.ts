import { expect, test } from 'vitest';
import { hopHeight, LOOK, phaseOf, stanceAt } from './liveliness';

const moments = Array.from({ length: 2000 }, (_, i) => stanceAt(i / 10, 3));

test('animals look both ways, but never too far', () => {
  const looks = moments.map(({ look }) => look);
  expect(Math.max(...looks)).toBeGreaterThan(LOOK * 0.8);
  expect(Math.min(...looks)).toBeLessThan(-LOOK * 0.8);
  expect(Math.max(...looks.map(Math.abs))).toBeLessThanOrEqual(LOOK);
});

test('movement is calm from one frame to the next', () => {
  for (let i = 0; i < 6000; i++) {
    const [a, b] = [stanceAt(i / 30, 7), stanceAt((i + 1) / 30, 7)];
    expect(Math.abs(a.look - b.look)).toBeLessThan(0.05);
    expect(Math.abs(a.wag - b.wag)).toBeLessThan(0.15);
  }
});

test('neighbours do not move in step', () => {
  expect(phaseOf({ x: 1, y: 0, z: 1 })).not.toBeCloseTo(phaseOf({ x: 2, y: 0, z: 1 }), 1);
});

test('a hop starts and ends on the ground', () => {
  expect(hopHeight(0)).toBe(0);
  expect(hopHeight(699)).toBeLessThan(0.02);
  expect(hopHeight(175)).toBeGreaterThan(0.3);
  expect(hopHeight(700)).toBeNull();
});
