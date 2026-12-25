import { expect, test } from 'vitest';
import { roadLinks } from '../blocks/links';
import type { Build } from '../types';
import { arrangeTown, plateWorld, TOWN_COLUMNS, TOWN_ROWS, townWorld } from './town';

const build = (id: number, blocks: Build['blocks'] = { '0,0,0': 'wood' }): Build => ({ id, blocks });

test('builds fill a small square, and keep their plots when others come and go', () => {
  const town = arrangeTown([], [build(1), build(2), build(3)], 1);
  expect([town[0], town[1], town[TOWN_COLUMNS]]).toEqual([1, 2, 3]);
  const later = arrangeTown(town, [build(1), build(3), build(4)], 1);
  expect([later[0], later[1], later[TOWN_COLUMNS]]).toEqual([1, 4, 3]);
});

test('empty builds have no plot, unless they are open', () => {
  expect(arrangeTown([], [build(1), build(2, {})], 1).filter(Boolean)).toEqual([1]);
  expect(arrangeTown([], [build(1), build(2, {})], 2).filter(Boolean)).toEqual([1, 2]);
});

test('there is room for every build', () => {
  const builds = Array.from({ length: 30 }, (_, i) => build(i + 1));
  const town = arrangeTown([], builds, 1);
  expect(town).toHaveLength(TOWN_COLUMNS * TOWN_ROWS);
  expect(town.filter(Boolean)).toHaveLength(30);
});

test('the open plate stays at the origin, with the others around it', () => {
  const builds = [build(1), build(2, { '3,2,4': 'woodstairs:1' }), build(3, { '5,-1,5': 'road' })];
  const world = townWorld(arrangeTown([], builds, 2), builds, 2);
  expect(world.blocks).toEqual({ '-16,0,0': 'wood', '3,2,4': 'woodstairs:1', '-11,-1,21': 'road' });
  expect(world).toMatchObject({ minX: -16, minZ: 0, maxX: 16, maxZ: 32 });
});

test('a plate shows the nearest edge of its neighbours, and roads join up with it', () => {
  const left = build(1, { '15,-1,5': 'road', '14,-1,5': 'road', '15,0,8': 'brick', '15,1,9': 'brick', '15,0,2': 'flower' });
  const open = build(2, { '0,-1,5': 'road' });
  const builds = [left, open];
  const town = arrangeTown([], builds, 2);
  const world = plateWorld(open.blocks, town, builds, 2);
  expect(world.neighbours).toEqual([{ dx: -1, dz: 0 }]);
  expect(world.blocks).toEqual({ '0,-1,5': 'road', '-1,-1,5': 'road', '-1,-1,8': 'brick' });
  expect(roadLinks(world.blocks, 0, 5)).toBe(8);
  const other = plateWorld(left.blocks, town, builds, 1);
  expect(other.blocks['16,-1,5']).toBe('road');
  expect(roadLinks(townWorld(town, builds, 1).blocks, 15, 5)).toBe(2 + 8);
});
