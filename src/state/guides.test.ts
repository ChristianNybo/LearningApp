import { beforeEach, expect, test } from 'vitest';
import { availableBlocks, traitsOf } from '../blocks/catalog';
import { ghostsOf, GUIDE_IDS, GUIDE_SHELVES, GUIDES, openGhosts, sizeOf } from '../blocks/guides';
import { typeOf } from '../blocks/placed';
import { linksOf } from '../blocks/links';
import { currentBuilds, guideOf, useGameStore } from './gameStore';
import { fromKey, isInBounds, toKey } from './grid';
import { herd } from './herd';
import { applySave, parseSave, serializeGame } from './persistence';
import { DEFAULT_SETTINGS } from './settings';
import { getWorld } from './world';

const game = () => useGameStore.getState();
const open = () => openGhosts(ghostsOf(guideOf(game()), game().blocks));

beforeEach(() => {
  herd.reset();
  useGameStore.setState({
    builds: [{ id: 1, blocks: {} }], currentBuildId: 1, blocks: { '3,0,3': 'wood' }, town: [], isTown: false, inventory: 200,
    mode: 'build', selectedBlock: 'grass', settings: DEFAULT_SETTINGS, ownedPacks: [], lastTurnable: null, guideMiss: null, guideDone: null,
  });
});

/** Builds until nothing is missing, or until the given number of blocks. */
function build(count = Infinity) {
  for (let i = 0; i < count && guideOf(game()); i++) {
    const [key, ghost] = Object.entries(open())[0]!;
    game().selectBlock(typeOf(ghost));
    expect(game().placeBlock(fromKey(key))).toBe(true);
  }
}

test.each(GUIDE_IDS)('%s fits on a plate, stands on the ground and hangs together', (id) => {
  const keys = Object.keys(GUIDES[id]);
  const reached = new Set(keys.filter((key) => fromKey(key).y === 0));
  for (const key of reached) {
    const { x, y, z } = fromKey(key);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
      const next = toKey({ x: x + dx, y: y + dy, z: z + dz });
      if (GUIDES[id][next]) reached.add(next);
    }
  }
  expect(reached.size).toBe(keys.length);
  expect(keys.every((key) => isInBounds(fromKey(key)))).toBe(true);
  expect(Object.values(GUIDES[id]).some((block) => traitsOf(typeOf(block)).isTile || traitsOf(typeOf(block)).isAnimal)).toBe(false);
});

test.each(GUIDE_IDS)('%s can be built, costs one block each, and is then free', (id) => {
  game().startGuide(id);
  build();
  expect(game().blocks).toEqual(GUIDES[id]);
  expect(game().inventory).toBe(200 - sizeOf(id));
  expect(game().guideDone).toEqual({ guide: id });
  expect(availableBlocks([], false)).toContain(game().selectedBlock);
  // Any block, anywhere, and any block can go.
  expect(game().placeBlock({ x: 0, y: 0, z: 0 })).toBe(true);
  expect(game().breakBlock(fromKey(Object.keys(GUIDES[id])[0]!))).toBe(true);
  expect(guideOf(game())).toBeUndefined();
});

test('wrong blocks, wrong places and later layers cost nothing', () => {
  game().startGuide('house');
  expect(game().selectedBlock).toBe('brick');
  const door = Object.keys(GUIDES.house).find((key) => GUIDES.house[key] === 'door')!;
  expect(game().placeBlock(fromKey(door))).toBe(false);
  expect(game().guideMiss).toEqual({ type: 'door' });
  expect(game().placeBlock({ x: 0, y: 0, z: 0 })).toBe(false);
  expect(game().placeBlock({ ...fromKey(door), y: 1 })).toBe(false);
  expect(game().blocks).toEqual({});
  expect(game().inventory).toBe(200);
  useGameStore.setState({ inventory: 0, selectedBlock: 'door' });
  expect(game().placeBlock(fromKey(door))).toBe(false);
  expect(game().blocks).toEqual({});
});

test('a removed block is missing again, and is paid back', () => {
  game().startGuide('tree');
  build(8);
  const [key] = Object.keys(game().blocks);
  expect(game().breakBlock(fromKey(key!))).toBe(true);
  expect(game().inventory).toBe(193);
  expect(Object.keys(open())).toEqual([key]);
  build();
  expect(game().blocks).toEqual(GUIDES.tree);
});

test('an unfinished model is saved, and is not taken for an empty build', () => {
  game().startGuide('castle');
  game().startNewBuild();
  game().startGuide('rocket');
  build(5);
  const builds = currentBuilds(game());
  expect(builds.map(({ guide }) => guide)).toEqual([undefined, 'castle', 'rocket']);
  applySave(parseSave(serializeGame())!);
  expect(currentBuilds(game())).toEqual(builds);
  expect(guideOf(game())).toBe('rocket');
  build();
  expect(currentBuilds(game()).map(({ guide }) => guide)).toEqual([undefined, 'castle', undefined]);
  expect(parseSave(JSON.stringify({ schemaVersion: 2, builds: [{ id: 1, blocks: {}, guide: 'moon' }] }))!.builds).toEqual([{ id: 1, blocks: {} }]);
});

test('in the town, unfinished models are shown but left alone', () => {
  game().startGuide('tree');
  build(2);
  game().openBuild(1);
  game().enterTown();
  const world = getWorld();
  expect(Object.keys(world.ghosts)).toHaveLength(sizeOf('tree') - 2);
  expect(world.modelAt({ x: 20, y: 0, z: 2 })).toBe(2);
  expect(world.modelAt({ x: 2, y: 0, z: 2 })).toBeNull();
  expect(game().placeBlock({ x: 17, y: 0, z: 2 })).toBe(false);
  expect(game().breakBlock({ x: 24, y: 0, z: 8 })).toBe(false);
  expect(game().placeBlock({ x: 2, y: 0, z: 2 })).toBe(true);
  expect(currentBuilds(game())[1]!.guide).toBe('tree');
});

test('the models in a tab start with the smallest', () => {
  for (const ids of Object.values(GUIDE_SHELVES)) {
    const sizes = ids.map(sizeOf);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
  }
});

test.each(['penguins', 'savanna', 'crocodiles', 'farmyard', 'monkeys'] as const)('%s has a closed fence with room for the largest animal', (id) => {
  const blocks = GUIDES[id];
  const inside = new Set(['8,0,9']);
  for (const key of inside) {
    const { x, y, z } = fromKey(key);
    expect(x > 4 && x < 12 && z > 4 && z < 11).toBe(true);
    for (const next of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]].map(([a, b]) => `${a},${y},${b}`)) {
      if (!blocks[next]) inside.add(next);
    }
  }
  for (const x of [7, 8]) for (const z of [8, 9, 10]) if (id !== 'crocodiles' || z !== 8) expect(inside.has(`${x},0,${z}`)).toBe(true);
  // The door joins the fence on both sides.
  expect(linksOf(blocks, typeOf(blocks['8,0,11']!), { x: 8, y: 0, z: 11 })).toBe(10);
});
