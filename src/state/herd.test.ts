import { beforeEach, expect, test } from 'vitest';
import { cellsOf, occupantOf } from '../blocks/space';
import { turnOf, typeOf } from '../blocks/placed';
import type { BlockMap, BlockType } from '../types';
import { useGameStore } from './gameStore';
import { fromKey, isInBounds, isSamePlate, toKey } from './grid';
import { applySave, parseSave, serializeGame } from './persistence';
import { createHerd, herd } from './herd';

/** The same "random" numbers every time. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const ring = (type: BlockType, from: number, to: number): BlockMap => {
  const blocks: BlockMap = {};
  for (let i = from; i <= to; i++) for (const [x, z] of [[i, from], [i, to], [from, i], [to, i]]) blocks[`${x},0,${z}`] = type;
  return blocks;
};

/** Runs for some minutes, and hands over the world after every quarter of a second. */
function run(blocks: BlockMap, seed: number, minutes: number, look: (now: BlockMap) => void, child: { x: number; y: number; z: number } | null = null) {
  const animals = createHerd(seeded(seed));
  animals.sync(blocks, 'test', 0);
  for (let now = 0; now < minutes * 60_000; now += 250) {
    animals.tick(now, child);
    look(animals.living(blocks).blocks);
  }
}

const spots = (blocks: BlockMap) => Object.entries(blocks).filter(([, b]) => ['pig', 'lion', 'elephant', 'monkey'].includes(typeOf(b)));

test('animals see most of their enclosure, but never get out or into each other', () => {
  for (const seed of [1, 2, 3]) {
    const blocks: BlockMap = { ...ring('woodfence', 2, 11), '6,0,11': 'gate', '4,0,4': 'pig', '9,0,9': 'lion', '6,0,7': 'elephant', '4,0,9': 'rock' };
    const visited = new Set<string>();
    // Collected, because calling `expect` for every cell takes longer than the walk itself.
    const wrong: string[] = [];
    run(blocks, seed, 20, (now) => {
      const taken = new Set<string>();
      if (Object.keys(now).length !== Object.keys(blocks).length) wrong.push('something is missing');
      for (const [key, block] of spots(now)) {
        for (const cell of cellsOf(typeOf(block), Number(block.split(':')[1] ?? 0) as 0, fromKey(key))) {
          if (cell.x <= 2 || cell.x >= 11 || cell.z <= 2 || cell.z >= 11) wrong.push(`${block} got out at ${key}`);
          if (taken.has(toKey(cell)) || toKey(cell) === '4,0,9') wrong.push(`${block} is inside something at ${key}`);
          taken.add(toKey(cell));
          visited.add(`${cell.x},${cell.z}`);
        }
      }
    });
    expect(wrong).toEqual([]);
    expect(visited.size).toBeGreaterThan(50);
  }
});

test('animals stay on the plate, and on the level they were placed on', () => {
  const blocks: BlockMap = { '0,0,0': 'pig', '9,1,9': 'monkey' };
  for (let x = 8; x < 11; x++) for (let z = 8; z < 11; z++) blocks[`${x},0,${z}`] = 'wood';
  const levels = new Set<string>();
  run(blocks, 5, 20, (now) => {
    for (const [key, block] of spots(now)) {
      expect(isInBounds(fromKey(key))).toBe(true);
      levels.add(`${block.split(':')[0]} ${fromKey(key).y}`);
    }
  });
  expect([...levels].sort()).toEqual(['monkey 1', 'pig 0']);
});

test('in a town, animals walk from plate to plate, but not into gaps, and are saved whole on one plate', () => {
  // Plates at (0, 0), (16, 0) and (0, 16). The one at (16, 16) is missing.
  const isInside = ({ x, z }: { x: number; z: number }) => x >= 0 && z >= 0 && x < 32 && z < 32 && !(x >= 16 && z >= 16);
  const blocks: BlockMap = { '8,0,8': 'elephant', '3,0,3': 'pig', '20,0,5': 'lion', '14,0,14': 'crocodile' };
  const animals = createHerd(seeded(6));
  animals.sync(blocks, 'town', 0, isInside);
  const plates = new Set<string>();
  const wrong: string[] = [];
  let across = 0;
  const cells = (map: BlockMap) => Object.entries(map).map(([key, block]) => cellsOf(typeOf(block), turnOf(block), fromKey(key)));
  for (let now = 0; now < 60 * 60_000; now += 500) {
    animals.tick(now, null);
    const living = animals.living(blocks).blocks;
    for (const own of cells(living)) {
      if (!own.every(isInside)) wrong.push(`outside at ${now}`);
      if (!own.every((cell) => isSamePlate(cell, own[0]!))) across++;
    }
    for (const [key, block] of Object.entries(living)) plates.add(`${typeOf(block)} ${Math.floor(fromKey(key).x / 16)},${Math.floor(fromKey(key).z / 16)}`);
    const saved = animals.settled(blocks)?.blocks ?? blocks;
    const all = cells(saved);
    if (all.length !== 4) wrong.push(`lost at ${now}`);
    if (!all.every((own) => own.every((cell) => isInside(cell) && isSamePlate(cell, own[0]!)))) wrong.push(`split at ${now}`);
    if (new Set(all.flat().map(toKey)).size !== all.flat().length) wrong.push(`overlap at ${now}`);
  }
  expect(wrong).toEqual([]);
  expect(across).toBeGreaterThan(0);
  expect(plates.size).toBeGreaterThan(8);
});

test('animals do not walk into the child', () => {
  run({ '5,0,5': 'pig' }, 6, 20, (now) => {
    const { x, z } = fromKey(spots(now)[0]![0]);
    expect(Math.hypot(x + 0.5 - 8.5, z + 0.5 - 8.5)).toBeGreaterThan(1.2);
  }, { x: 8.5, y: 1.5, z: 8.5 });
});

// The game itself, with the herd it uses.
const store = () => useGameStore.getState();
beforeEach(() => {
  herd.reset();
  useGameStore.setState(useGameStore.getInitialState(), true);
});

/** Lets the animals walk until one has left its home. */
function walkAway(home: string) {
  let now = 0;
  const sync = () => herd.sync(store().blocks, 'game', now);
  sync();
  for (; now < 600_000; now += 250) {
    herd.tick(now, null);
    const place = [...herd.living(store().blocks).homes].find(([, from]) => from === home)?.[0];
    if (place && fromKey(place).x !== fromKey(home).x && fromKey(place).z !== fromKey(home).z) return place;
  }
  throw new Error('It never left');
}

test('the save keeps the home, and an animal is removed where it is', () => {
  store().selectBlock('pig');
  store().placeBlock({ x: 5, y: 0, z: 5 });
  const saved = store().blocks;
  const place = walkAway('5,0,5');
  expect(store().blocks).toBe(saved);
  expect(store().breakBlock({ x: 5, y: 0, z: 5 })).toBe(false);
  expect(store().breakBlock(fromKey(place))).toBe(true);
  expect(store().blocks).toEqual({});
});

test('the game is saved with animals where they are, and they go on from there', () => {
  const store = useGameStore.getState;
  herd.reset();
  useGameStore.setState({ blocks: { '8,0,8': 'pig', '3,0,3': 'wood' }, builds: [{ id: 1, blocks: {} }], currentBuildId: 1, isTown: false });
  let now = 0;
  const walk = () => {
    herd.sync(store().blocks, 'game', now);
    for (let i = 0; i < 400; i++) herd.tick((now += 250), null);
  };
  walk();
  const living = herd.living(store().blocks).blocks;
  expect(living['8,0,8']).toBeUndefined();
  expect(parseSave(serializeGame())!.builds[0]!.blocks).toEqual(living);
  // Saving does not disturb the game, and settling does not move anyone.
  expect(store().blocks['8,0,8']).toBe('pig');
  store().settleAnimals();
  expect(store().blocks).toEqual(living);
  expect(herd.living(store().blocks).blocks).toEqual(living);
  applySave(parseSave(serializeGame())!);
  herd.sync(store().blocks, 'game', now);
  expect(herd.living(store().blocks).blocks).toEqual(living);
});

test('building on an empty home gives the animal a new home, and it is not in the way anywhere else', () => {
  store().selectBlock('pig');
  store().placeBlock({ x: 5, y: 0, z: 5 });
  const place = walkAway('5,0,5');
  store().selectBlock('wood');
  expect(store().placeBlock(fromKey(place))).toBe(false);
  expect(store().placeBlock({ x: 5, y: 0, z: 5 })).toBe(true);
  expect(store().blocks['5,0,5']).toBe('wood');
  expect(typeOf(store().blocks[place]!)).toBe('pig');
  expect(Object.keys(store().blocks)).toHaveLength(2);
});

test('an animal that has walked off is turned where it is', () => {
  store().selectBlock('pig');
  store().placeBlock({ x: 5, y: 0, z: 5 });
  const place = walkAway('5,0,5');
  store().turnLast();
  expect(Object.keys(store().blocks)).toEqual([place]);
  expect(store().lastTurnable).toBe(place);
});

test('nothing is lost or doubled when a child builds among many animals', () => {
  const random = seeded(9);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
  store().addBlocks(5000);
  const total = store().inventory;
  const wrong: string[] = [];
  let now = 0;
  for (let i = 0; i < 1500; i++) {
    const at = { x: Math.floor(random() * 16), y: Math.floor(random() * 2), z: Math.floor(random() * 16) };
    const choice = random();
    if (choice < 0.55) {
      store().selectBlock(pick(['wood', 'woodfence', 'pig', 'lion', 'elephant', 'cow'] as const));
      store().placeBlock(at, pick([0, 1, 2, 3] as const));
    } else if (choice < 0.65) store().turnLast();
    else {
      const there = occupantOf(herd.living(store().blocks).blocks, at);
      if (there) expect(store().breakBlock(fromKey(there.key))).toBe(true);
    }
    herd.sync(store().blocks, 'game', now);
    for (let k = 0; k < 6; k++) herd.tick((now += 500), null);

    const { blocks, inventory } = store();
    expect(inventory + Object.keys(blocks).length).toBe(total);
    for (const map of [blocks, herd.living(blocks).blocks]) {
      const taken = new Set<string>();
      expect(Object.keys(map)).toHaveLength(Object.keys(blocks).length);
      for (const [key, block] of Object.entries(map)) {
        for (const cell of cellsOf(typeOf(block), Number(block.split(':')[1] ?? 0) as 0, fromKey(key))) {
          if (taken.has(toKey(cell))) wrong.push(`${i}: ${block} at ${key}`);
          taken.add(toKey(cell));
        }
      }
    }
  }
  expect(wrong).toEqual([]);
}, 20_000);
