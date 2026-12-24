import { expect, test } from 'vitest';
import { padDirection, STANDING, walkFrom } from './walk';

test('the pad gives eight directions with a still middle', () => {
  expect(padDirection(3, -4, 12)).toEqual(STANDING);
  expect(padDirection(2, -50, 12)).toEqual({ right: 0, ahead: 1 });
  expect(padDirection(-3, 50, 12)).toEqual({ right: 0, ahead: -1 });
  expect(padDirection(50, 4, 12)).toEqual({ right: 1, ahead: 0 });
  expect(padDirection(-50, -1, 12)).toEqual({ right: -1, ahead: 0 });
  expect(padDirection(40, -38, 12)).toEqual({ right: 0.707, ahead: 0.707 });
});

test('walking follows the way the camera faces', () => {
  const middle = { x: 8, z: 8 };
  // Camera south of the grid, looking north.
  expect(walkFrom(middle, 0, { right: 0, ahead: 2 })).toEqual({ x: 8, z: 6 });
  expect(walkFrom(middle, 0, { right: 2, ahead: 0 })).toEqual({ x: 10, z: 8 });
  // Camera east of the grid, looking west.
  const west = walkFrom(middle, Math.PI / 2, { right: 0, ahead: 2 });
  expect(west.x).toBeCloseTo(6);
  expect(west.z).toBeCloseTo(8);
  const north = walkFrom(middle, Math.PI / 2, { right: 2, ahead: 0 });
  expect(north.x).toBeCloseTo(8);
  expect(north.z).toBeCloseTo(6);
});

test('walking stops at the edge of the grid', () => {
  expect(walkFrom({ x: 15.5, z: 0.5 }, 0, { right: 5, ahead: 5 })).toEqual({ x: 16, z: 0 });
});
