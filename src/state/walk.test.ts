import { expect, test } from 'vitest';
import { padDirection, STANDING } from './walk';

test('the pad gives eight directions with a still middle', () => {
  expect(padDirection(3, -4, 12)).toEqual(STANDING);
  expect(padDirection(2, -50, 12)).toEqual({ right: 0, ahead: 1 });
  expect(padDirection(-3, 50, 12)).toEqual({ right: 0, ahead: -1 });
  expect(padDirection(50, 4, 12)).toEqual({ right: 1, ahead: 0 });
  expect(padDirection(-50, -1, 12)).toEqual({ right: -1, ahead: 0 });
  expect(padDirection(40, -38, 12)).toEqual({ right: 0.707, ahead: 0.707 });
});
