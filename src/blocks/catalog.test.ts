import { expect, test } from 'vitest';
import { daDK } from '../i18n/da-DK';
import { BLOCK_TYPES } from '../types';
import { availableBlocks, PACKS, STARTER_BLOCKS } from './catalog';

test('every block type is a starter block or in exactly one pack', () => {
  const all = [...STARTER_BLOCKS, ...PACKS.flatMap(({ blocks }) => blocks)];
  expect([...all].sort()).toEqual([...BLOCK_TYPES].sort());
  expect(BLOCK_TYPES.every((type) => daDK.blocks[type])).toBe(true);
});

test('packs add their blocks, and unlimited mode has them all', () => {
  expect(availableBlocks([], false)).toEqual(STARTER_BLOCKS);
  expect(availableBlocks(['garden'], false)).toHaveLength(10);
  expect(availableBlocks([], true)).toHaveLength(BLOCK_TYPES.length);
});
