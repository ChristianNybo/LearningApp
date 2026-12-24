import { expect, test } from 'vitest';
import { createTapTracker } from './tapTracker';

test('a small wobble is still a tap', () => {
  const taps = createTapTracker();
  taps.down(1, 100, 100);
  taps.move(1, 105, 104);
  expect(taps.up(1, 104, 103)).toBe(true);
});

test('a drag that returns to its start is not a tap', () => {
  const taps = createTapTracker();
  taps.down(1, 100, 100);
  taps.move(1, 140, 100);
  expect(taps.up(1, 100, 100)).toBe(false);
});

test('neither finger of a pinch is a tap, but the next touch can be', () => {
  const taps = createTapTracker();
  taps.down(1, 100, 100);
  taps.down(2, 200, 200);
  expect(taps.up(2, 200, 200)).toBe(false);
  expect(taps.up(1, 100, 100)).toBe(false);
  taps.down(3, 50, 50);
  expect(taps.up(3, 50, 50)).toBe(true);
});

test('cancelled and unknown pointers are not taps', () => {
  const taps = createTapTracker();
  taps.down(1, 0, 0);
  taps.cancel(1);
  expect(taps.up(1, 0, 0)).toBe(false);
});
