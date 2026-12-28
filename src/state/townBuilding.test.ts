import { beforeEach, expect, test } from 'vitest';
import { cellsOf } from '../blocks/space';
import { turnOf, typeOf } from '../blocks/placed';
import { BLOCK_TYPES, type BlockMap, type Build } from '../types';
import { areaOf, currentBuilds, MAX_BUILDS, useGameStore, valueOf } from './gameStore';
import { fromKey, isGroundCell, isInBounds, toKey } from './grid';
import { DINOSAUR_TYPES, layerOf } from '../blocks/dinosaurs';
import { herd } from './herd';
import { parseSave, applySave, serializeGame } from './persistence';
import { getWorld } from './world';
import { DEFAULT_SETTINGS } from './settings';

const game = () => useGameStore.getState();
const blocksOf = (id: number) => currentBuilds(game()).find((build) => build.id === id)?.blocks;

/** Plots 0, 1 and 4: the open one, one to the right and one in front. The plot at (16, 16) is a gap. */
function start(builds: Build[] = [1, 2, 3].map((id) => ({ id, blocks: { '3,0,3': 'wood' } })), inventory = 100) {
  herd.reset();
  useGameStore.setState({
    builds, currentBuildId: 1, blocks: builds[0]!.blocks, town: [], isTown: false,
    inventory, mode: 'build', selectedBlock: 'brick', settings: DEFAULT_SETTINGS, lastTurnable: null,
  });
  game().enterTown();
}
beforeEach(() => start());

test('a block is saved with the plate it is placed on', () => {
  expect(game().placeBlock({ x: 15, y: 0, z: 5 })).toBe(true);
  expect(game().placeBlock({ x: 16, y: 0, z: 5 })).toBe(true);
  expect(game().placeBlock({ x: 2, y: 0, z: 31 })).toBe(true);
  expect(blocksOf(1)).toEqual({ '3,0,3': 'wood', '15,0,5': 'brick' });
  expect(blocksOf(2)).toEqual({ '3,0,3': 'wood', '0,0,5': 'brick' });
  expect(blocksOf(3)).toEqual({ '3,0,3': 'wood', '2,0,15': 'brick' });
  expect(game().inventory).toBe(97);
  expect(game().breakBlock({ x: 19, y: 0, z: 3 })).toBe(true);
  expect(blocksOf(2)).toEqual({ '0,0,5': 'brick' });
  expect(game().inventory).toBe(98);
});

test('building in a gap starts a plate there, and outside the town nothing happens', () => {
  expect(game().placeBlock({ x: 20, y: 0, z: 20 })).toBe(true);
  expect(game().builds).toHaveLength(4);
  expect(game().town[5]).toBe(4);
  expect(blocksOf(4)).toEqual({ '4,0,4': 'brick' });
  expect(game().currentBuildId).toBe(1);
  for (const [x, z] of [[-1, 0], [32, 0], [0, 32], [0, -1]] as const) expect(game().placeBlock({ x, y: 0, z })).toBe(false);
  expect(game().inventory).toBe(99);
});

test('there is a limit to how many plates a gap can start', () => {
  const builds: Build[] = Array.from({ length: MAX_BUILDS }, (_, i) => ({ id: i + 1, blocks: { '3,0,3': 'wood' } }));
  start(builds);
  const gap = game().town.indexOf(null);
  const at = { x: (gap % 4) * 16 + 3, y: 0, z: Math.floor(gap / 4) * 16 + 3 };
  expect(game().placeBlock(at)).toBe(false);
  expect(game().inventory).toBe(100);
  game().addPlate();
  expect(game().builds).toHaveLength(MAX_BUILDS);
});

test('a new plate goes into the town without leaving it', () => {
  game().addPlate();
  expect(game()).toMatchObject({ isTown: true, currentBuildId: 1 });
  expect(game().town[5]).toBe(4);
  expect(blocksOf(4)).toEqual({});
});

test('stairs turn across the edge, and large animals stay on one plate', () => {
  useGameStore.setState({ selectedBlock: 'woodstairs' });
  game().placeBlock({ x: 15, y: 0, z: 8 }, 1);
  game().placeBlock({ x: 16, y: 0, z: 8 }, 3);
  expect(blocksOf(2)!['0,0,8']).toBe('woodstairs:1');
  game().turnLast();
  expect(blocksOf(2)!['0,0,8']).toBe('woodstairs:2');
  useGameStore.setState({ selectedBlock: 'elephant' });
  for (const [x, z] of [[15, 12], [16, 14], [12, 15], [12, 16]] as const) game().placeBlock({ x, y: 0, z }, 0);
  const elephants = currentBuilds(game()).flatMap(({ blocks }) => Object.entries(blocks).filter(([, block]) => typeOf(block) === 'elephant'));
  expect(elephants.length).toBeGreaterThan(1);
  for (const [key, block] of elephants) expect(cellsOf('elephant', turnOf(block), fromKey(key)).every(isInBounds)).toBe(true);
});

test('the game opens in the town again, also from a save', () => {
  game().placeBlock({ x: 20, y: 0, z: 20 });
  const text = serializeGame();
  const builds = currentBuilds(game());
  start([{ id: 1, blocks: {} }]);
  applySave(parseSave(text)!);
  expect(game().isTown).toBe(true);
  expect(currentBuilds(game())).toEqual(builds);
  game().openBuild(4);
  expect(game()).toMatchObject({ isTown: false, blocks: { '4,0,4': 'brick' } });
});

test('random building all over the town loses nothing', () => {
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const pick = (n: number) => Math.floor(random() * n);
  start([{ id: 1, blocks: {} }, { id: 2, blocks: { '3,0,3': 'wood' } }, { id: 3, blocks: { '3,0,3': 'wood' } }], 5000);
  const mistakes: string[] = [];
  const count = (blocks: BlockMap) => Object.keys(blocks).length;
  const sold = BLOCK_TYPES.filter((type) => layerOf(type) === null);
  let hatched = 0;
  let now = 0;
  for (let i = 0; i < 1500; i++) {
    // Dinosaurs lay eggs all the time, and every other one hatches.
    if (i % 10 === 0) game().layEgg(DINOSAUR_TYPES[pick(4)]!, null);
    if (i % 20 === 5) {
      const all = areaOf(game()).blocks;
      const egg = Object.keys(all).find((key) => layerOf(typeOf(all[key]!)));
      if (egg) {
        game().hatchEgg(egg);
        hatched++;
      }
    }
    const { blocks } = areaOf(game());
    herd.sync(blocks, `${game().currentBuildId}/${game().isTown}`, (now += 900), getWorld().isOnPlate);
    herd.tick(now, null);
    const action = random();
    if (action < 0.65) {
      useGameStore.setState({ selectedBlock: sold[pick(sold.length)]! });
      game().placeBlock({ x: pick(34) - 1, y: pick(4) - 1, z: pick(34) - 1 }, pick(4) as 0 | 1 | 2 | 3);
    } else if (action < 0.75) game().turnLast();
    else if (action < 0.77) game().settleAnimals();
    else if (action < 0.78) applySave(parseSave(serializeGame())!);
    else if (action < 0.785) game().swapPlots(pick(6), pick(6));
    else if (action < 0.79) {
      game().openBuild(1 + pick(3));
      game().enterTown();
    }
    else {
      const keys = Object.keys(herd.living(blocks).blocks);
      if (keys.length) game().breakBlock(fromKey(keys[pick(keys.length)]!));
    }
    const builds = currentBuilds(game());
    const total = builds.reduce((sum, build) => sum + count(build.blocks), 0);
    const value = builds.reduce((sum, build) => sum + valueOf(build.blocks), 0);
    if (value + game().inventory !== 5002 + hatched) mistakes.push(`${i}: ${total} blocks and ${game().inventory} left`);
    if (total !== count(areaOf(game()).blocks)) mistakes.push(`${i}: the town does not show everything`);
  }
  game().settleAnimals();
  for (const { id, blocks } of currentBuilds(game())) {
    for (const key of Object.keys(blocks)) {
      const cell = fromKey(key);
      if (!(isInBounds(cell) || isGroundCell(cell)) || toKey(cell) !== key) mistakes.push(`${id}: ${key}`);
    }
  }
  expect(mistakes).toEqual([]);
  expect(hatched).toBeGreaterThan(5);
  expect(game().builds.length).toBeGreaterThanOrEqual(4);
  expect(parseSave(serializeGame())!.builds).toEqual(currentBuilds(game()));
}, 20_000);

test('any number of empty plates can be added where the child wants them, and removed again', () => {
  start([{ id: 1, blocks: { '3,0,3': 'wood' } }]);
  for (const plot of [5, 1, 9]) game().addPlate(plot);
  game().addPlate();
  expect(game().builds).toHaveLength(5);
  expect([5, 1, 9].map((plot) => game().town[plot])).toEqual([2, 3, 4]);
  // Not on top of a plate.
  game().addPlate(5);
  expect(game().builds).toHaveLength(5);
  const builds = currentBuilds(game());
  const { town } = game();
  applySave(parseSave(serializeGame())!);
  expect(currentBuilds(game())).toEqual(builds);
  expect(game().town).toEqual(town);
  expect(game().placeBlock({ x: 20, y: 0, z: 20 })).toBe(true);
  expect(game().builds.find(({ id }) => id === 2)!.blocks).toEqual({ '4,0,4': 'brick' });
  const { inventory } = game();
  game().deleteBuild(3);
  expect(game().town[1]).toBeNull();
  expect(game().inventory).toBe(inventory);
  for (let i = 0; i < 40; i++) game().addPlate();
  expect(game().builds).toHaveLength(MAX_BUILDS);
});
