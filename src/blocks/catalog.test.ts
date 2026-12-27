import { expect, test } from 'vitest';
import { daDK } from '../i18n/da-DK';
import { BLOCK_TYPES } from '../types';
import { DINOSAURS } from './dinosaurs';
import { availableBlocks, blockGroups, PACK_IDS, PACKS, STARTER_BLOCKS } from './catalog';

const hatched = Object.values(DINOSAURS).flatMap(({ egg, baby }) => [egg, baby]);

test('every block type is a starter block, in exactly one pack, or comes from a dinosaur', () => {
  const all = [...STARTER_BLOCKS, ...PACKS.flatMap(({ blocks }) => blocks), ...hatched];
  expect([...all].sort()).toEqual([...BLOCK_TYPES].sort());
  expect(BLOCK_TYPES.every((type) => daDK.blocks[type])).toBe(true);
});

test('packs add their blocks, and unlimited mode has them all', () => {
  expect(availableBlocks([], false)).toEqual(STARTER_BLOCKS);
  expect(availableBlocks(['garden'], false)).toHaveLength(10);
  expect(availableBlocks([], true)).toHaveLength(BLOCK_TYPES.length - hatched.length);
});

test('every pack is sold, and animals and metals share a tab', () => {
  expect(PACKS.map(({ id }) => id).sort()).toEqual([...PACK_IDS].sort());
  const groups = blockGroups(['garden', 'farm', 'lion', 'silver', 'elephant'], false);
  expect(groups.map(({ id }) => id)).toEqual(['starter', 'garden', 'animals', 'metals']);
  expect(groups[2]!.blocks).toEqual(['chicken', 'pig', 'sheep', 'cow', 'lion', 'elephant']);
});
