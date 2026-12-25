import { beforeEach, expect, test } from 'vitest';
import { cellsOf } from '../blocks/space';
import { turnOf } from '../blocks/placed';
import type { BlockType } from '../types';
import { STARTING_BLOCKS, useGameStore } from './gameStore';
import { MAX_HEIGHT } from './grid';

const store = () => useGameStore.getState();
beforeEach(() => useGameStore.setState(useGameStore.getInitialState(), true));

test('placing spends one block and breaking refunds it, whatever the type', () => {
  store().selectBlock('brick');
  expect(store().placeBlock({ x: 1, y: 0, z: 1 })).toBe(true);
  expect(store().blocks).toEqual({ '1,0,1': 'brick' });
  expect(store().inventory).toBe(STARTING_BLOCKS - 1);
  expect(store().breakBlock({ x: 1, y: 0, z: 1 })).toBe(true);
  expect(store().blocks).toEqual({});
  expect(store().inventory).toBe(STARTING_BLOCKS);
});

test('occupied and out-of-bounds cells cost nothing', () => {
  store().placeBlock({ x: 0, y: 0, z: 0 });
  expect(store().placeBlock({ x: 0, y: 0, z: 0 })).toBe(false);
  expect(store().placeBlock({ x: -1, y: 0, z: 0 })).toBe(false);
  expect(store().placeBlock({ x: 0, y: MAX_HEIGHT, z: 0 })).toBe(false);
  expect(store().inventory).toBe(STARTING_BLOCKS - 1);
});

test('breaking an empty cell refunds nothing', () => {
  expect(store().breakBlock({ x: 3, y: 0, z: 3 })).toBe(false);
  expect(store().inventory).toBe(STARTING_BLOCKS);
});

test('building stops at zero and nudges the counter', () => {
  for (let i = 0; i < STARTING_BLOCKS; i++) store().placeBlock({ x: i % 16, y: 0, z: Math.floor(i / 16) });
  expect(store().inventory).toBe(0);
  expect(store().placeBlock({ x: 9, y: 0, z: 9 })).toBe(false);
  expect(store().inventory).toBe(0);
  expect(store().emptyPoolNudges).toBe(1);
});

test('choosing a block leaves break mode', () => {
  store().setMode('break');
  store().selectBlock('door');
  expect(store().mode).toBe('build');
});

test('creative mode neither spends nor refunds, even with an empty pool', () => {
  useGameStore.setState({ inventory: 0 });
  store().updateSettings({ creativeMode: true });
  expect(store().placeBlock({ x: 2, y: 0, z: 2 })).toBe(true);
  expect(store().inventory).toBe(0);
  expect(store().breakBlock({ x: 2, y: 0, z: 2 })).toBe(true);
  expect(store().inventory).toBe(0);
});

test('clearing the world returns every block to the pool', () => {
  store().placeBlock({ x: 0, y: 0, z: 0 });
  store().placeBlock({ x: 1, y: 0, z: 0 });
  store().clearWorld();
  expect(store().blocks).toEqual({});
  expect(store().inventory).toBe(STARTING_BLOCKS);
});

test('builds keep their own blocks and share the pool', () => {
  store().placeBlock({ x: 0, y: 0, z: 0 });
  store().startNewBuild();
  expect(store().blocks).toEqual({});
  expect(store().currentBuildId).toBe(2);
  store().placeBlock({ x: 5, y: 0, z: 5 });
  store().placeBlock({ x: 6, y: 0, z: 5 });
  store().openBuild(1);
  expect(store().blocks).toEqual({ '0,0,0': 'grass' });
  store().openBuild(2);
  expect(Object.keys(store().blocks)).toHaveLength(2);
  // Opening and closing builds never creates or loses blocks.
  expect(store().inventory).toBe(STARTING_BLOCKS - 3);
});

test('starting a new build reuses an empty one', () => {
  store().startNewBuild();
  expect(store().builds).toHaveLength(1);
  store().placeBlock({ x: 0, y: 0, z: 0 });
  store().startNewBuild();
  store().openBuild(1);
  store().startNewBuild();
  expect(store().builds).toHaveLength(2);
  expect(store().currentBuildId).toBe(2);
});

test('deleting a build returns its blocks and leaves a build open', () => {
  store().placeBlock({ x: 0, y: 0, z: 0 });
  store().startNewBuild();
  store().placeBlock({ x: 1, y: 0, z: 0 });
  store().deleteBuild(2);
  expect(store().blocks).toEqual({ '0,0,0': 'grass' });
  expect(store().inventory).toBe(STARTING_BLOCKS - 1);
  store().deleteBuild(1);
  expect(store().blocks).toEqual({});
  expect(store().builds).toHaveLength(1);
  expect(store().inventory).toBe(STARTING_BLOCKS);
});

test('a pack is paid for once and its first block is picked', () => {
  store().setMode('break');
  expect(store().buyPack('colors')).toBe(true);
  expect(store().inventory).toBe(STARTING_BLOCKS - 8);
  expect(store()).toMatchObject({ ownedPacks: ['colors'], selectedBlock: 'red', mode: 'build' });
  expect(store().buyPack('colors')).toBe(false);
  expect(store().inventory).toBe(STARTING_BLOCKS - 8);
});

test('a pack that is too expensive changes nothing', () => {
  expect(store().buyPack('magic')).toBe(false);
  expect(store()).toMatchObject({ ownedPacks: [], inventory: STARTING_BLOCKS });
});

test('leaving unlimited mode puts away blocks that were not bought', () => {
  store().updateSettings({ creativeMode: true });
  store().selectBlock('rainbow');
  store().updateSettings({ creativeMode: false });
  expect(store().selectedBlock).toBe('grass');
});

test('stairs rise the way the child looks, and turn on request', () => {
  store().selectBlock('woodstairs');
  store().placeBlock({ x: 3, y: 0, z: 3 }, 1);
  expect(store().blocks['3,0,3']).toBe('woodstairs:1');
  const { inventory } = store();
  store().turnLast();
  expect(store().blocks['3,0,3']).toBe('woodstairs:2');
  store().turnLast();
  store().turnLast();
  expect(store().blocks['3,0,3']).toBe('woodstairs');
  expect(store().inventory).toBe(inventory);
});

test('a roof piece lines up with the last one beside it, but not with one far away', () => {
  store().selectBlock('roofslope');
  store().placeBlock({ x: 3, y: 0, z: 3 }, 1);
  store().placeBlock({ x: 3, y: 0, z: 4 }, 0);
  store().placeBlock({ x: 9, y: 0, z: 4 }, 3);
  expect(store().blocks).toEqual({ '3,0,3': 'roofslope:1', '3,0,4': 'roofslope:1', '9,0,4': 'roofslope:3' });
});

test('a roof can be laid all the way round a house without turning anything', () => {
  store().updateSettings({ creativeMode: true });
  const lay = (type: BlockType, x: number, z: number) => {
    store().selectBlock(type);
    store().placeBlock({ x, y: 0, z }, 0);
  };
  // Round the outside of a square, always looking the same way.
  for (const x of [4, 5, 6]) lay('roofslope', x, 8);
  lay('roofslopeouter', 7, 8);
  for (const z of [7, 6, 5]) lay('roofslope', 7, z);
  lay('roofslopeouter', 7, 4);
  for (const x of [6, 5, 4]) lay('roofslope', x, 4);
  lay('roofslopeouter', 3, 4);
  for (const z of [5, 6, 7]) lay('roofslope', 3, z);
  lay('roofslopeouter', 3, 8);
  const { blocks } = store();
  expect(['5,0,8', '7,0,6', '5,0,4', '3,0,6'].map((key) => blocks[key])).toEqual(['roofslope', 'roofslope:1', 'roofslope:2', 'roofslope:3']);
  expect(['7,0,8', '7,0,4', '3,0,4', '3,0,8'].map((key) => blocks[key])).toEqual(
    ['roofslopeouter', 'roofslopeouter:1', 'roofslopeouter:2', 'roofslopeouter:3'],
  );
});

test('an inner corner joins two sides of stairs, and can still be turned by hand', () => {
  store().selectBlock('woodstairs');
  store().placeBlock({ x: 5, y: 0, z: 5 }, 0);
  store().placeBlock({ x: 4, y: 0, z: 6 }, 1);
  store().turnLast();
  store().selectBlock('woodstairsinner');
  store().placeBlock({ x: 4, y: 0, z: 5 }, 2);
  expect(store().blocks).toEqual({ '5,0,5': 'woodstairs', '4,0,6': 'woodstairs:1', '4,0,5': 'woodstairsinner' });
  store().turnLast();
  expect(store().blocks['4,0,5']).toBe('woodstairsinner:1');
});

test('ordinary blocks have no direction, and turning needs something to turn', () => {
  store().selectBlock('wood');
  store().placeBlock({ x: 3, y: 0, z: 3 }, 2);
  store().turnLast();
  expect(store().blocks).toEqual({ '3,0,3': 'wood' });
  store().selectBlock('roofslope');
  store().placeBlock({ x: 5, y: 0, z: 5 }, 2);
  store().breakBlock({ x: 5, y: 0, z: 5 });
  store().turnLast();
  expect(store().blocks).toEqual({ '3,0,3': 'wood' });
});

test('floor tiles lie on the ground, cost a block and can be swapped for free', () => {
  const at = { x: 3, y: -1, z: 3 };
  store().placeBlock(at);
  expect(store().blocks).toEqual({});
  store().selectBlock('road');
  expect(store().placeBlock({ x: 3, y: 0, z: 3 })).toBe(false);
  expect(store().placeBlock(at)).toBe(true);
  expect(store().placeBlock(at)).toBe(false);
  expect(store().inventory).toBe(STARTING_BLOCKS - 1);
  store().selectBlock('pavement');
  expect(store().placeBlock(at)).toBe(true);
  expect(store().blocks).toEqual({ '3,-1,3': 'pavement' });
  expect(store().inventory).toBe(STARTING_BLOCKS - 1);
  store().selectBlock('wood');
  expect(store().placeBlock({ x: 3, y: 0, z: 3 })).toBe(true);
  store().breakBlock({ x: 3, y: 0, z: 3 });
  store().breakBlock(at);
  expect(store()).toMatchObject({ blocks: {}, inventory: STARTING_BLOCKS });
});

test('moving a build in the town swaps the two plots', () => {
  store().placeBlock({ x: 1, y: 0, z: 1 });
  store().startNewBuild();
  store().swapPlots(0, 1);
  expect(store().town.slice(0, 2)).toEqual([2, 1]);
  store().deleteBuild(1);
  expect(store().town.slice(0, 2)).toEqual([2, null]);
});

test('a large animal costs one block, keeps its room and can be removed', () => {
  store().selectBlock('elephant');
  expect(store().placeBlock({ x: 5, y: 0, z: 5 }, 0)).toBe(true);
  expect(store().inventory).toBe(STARTING_BLOCKS - 1);
  store().selectBlock('wood');
  expect(store().placeBlock({ x: 6, y: 1, z: 3 })).toBe(false);
  store().breakBlock({ x: 5, y: 0, z: 5 });
  expect(store()).toMatchObject({ blocks: {}, inventory: STARTING_BLOCKS });
});

test('an animal at the edge turns to where there is room, and is not placed without any', () => {
  store().selectBlock('lion');
  expect(store().placeBlock({ x: 5, y: 0, z: 0 }, 0)).toBe(true);
  expect(store().blocks['5,0,0']).not.toBe('lion:0');
  store().clearWorld();
  store().selectBlock('wood');
  for (const [x, z] of [[4, 5], [6, 5], [5, 4], [5, 6]] as const) store().placeBlock({ x, y: 0, z });
  store().selectBlock('lion');
  expect(store().placeBlock({ x: 5, y: 0, z: 5 }, 0)).toBe(false);
});

test('animals stand on blocks but never on each other', () => {
  const place = (type: BlockType, x: number, y: number, z: number) => {
    store().selectBlock(type);
    return store().placeBlock({ x, y, z }, 0);
  };
  expect(place('wood', 5, 0, 5)).toBe(true);
  expect(place('pig', 5, 1, 5)).toBe(true);
  const { inventory } = store();
  expect(place('monkey', 5, 2, 5)).toBe(false);
  expect(store().inventory).toBe(inventory);
  // On the back of an elephant, away from the cell it is saved in.
  expect(place('elephant', 9, 0, 9)).toBe(true);
  expect(place('penguin', 10, 2, 7)).toBe(false);
  // Other blocks may still be put on top.
  expect(place('wood', 10, 2, 7)).toBe(true);
});

test('a large animal does not turn in over another animal', () => {
  store().selectBlock('pig');
  store().placeBlock({ x: 6, y: 0, z: 5 });
  store().selectBlock('lion');
  store().selectBlock('wood');
  store().placeBlock({ x: 5, y: 0, z: 5 });
  store().selectBlock('lion');
  store().placeBlock({ x: 5, y: 1, z: 5 }, 0);
  for (let i = 0; i < 4; i++) {
    store().turnLast();
    const turn = turnOf(store().blocks['5,1,5']!);
    expect(cellsOf('lion', turn, { x: 5, y: 1, z: 5 })).not.toContainEqual({ x: 6, y: 1, z: 5 });
  }
});

test('animals drop to the nearest surface instead of hanging in the air', () => {
  store().selectBlock('wood');
  store().placeBlock({ x: 3, y: 0, z: 3 });
  store().placeBlock({ x: 3, y: 5, z: 3 });
  store().selectBlock('pig');
  store().placeBlock({ x: 3, y: 3, z: 3 });
  store().placeBlock({ x: 8, y: 6, z: 8 });
  expect(store().blocks).toMatchObject({ '3,1,3': 'pig', '8,0,8': 'pig' });
  // Other blocks can still be placed anywhere.
  expect(store().blocks).toHaveProperty(['3,5,3']);
});

test('an animal drops when the block under it is removed, and can still be turned', () => {
  store().selectBlock('wood');
  for (const y of [0, 1]) store().placeBlock({ x: 5, y, z: 5 });
  store().selectBlock('elephant');
  store().placeBlock({ x: 5, y: 2, z: 5 }, 0);
  expect(store().blocks['5,2,5']).toBe('elephant');
  store().breakBlock({ x: 5, y: 1, z: 5 });
  expect(store().blocks).toEqual({ '5,0,5': 'wood', '5,1,5': 'elephant' });
  store().breakBlock({ x: 5, y: 0, z: 5 });
  store().turnLast();
  expect(store().blocks).toEqual({ '5,0,5': 'elephant:1' });
  expect(store().inventory).toBe(STARTING_BLOCKS - 1);
});

test('an animal stays put when it would drop onto another animal', () => {
  store().selectBlock('pig');
  store().placeBlock({ x: 5, y: 0, z: 5 });
  store().selectBlock('wood');
  store().placeBlock({ x: 5, y: 1, z: 5 });
  store().selectBlock('monkey');
  store().placeBlock({ x: 5, y: 2, z: 5 });
  store().breakBlock({ x: 5, y: 1, z: 5 });
  expect(store().blocks).toEqual({ '5,0,5': 'pig', '5,2,5': 'monkey' });
});
