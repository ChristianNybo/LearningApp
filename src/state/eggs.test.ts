import { beforeEach, expect, test } from 'vitest';
import { DINOSAUR_TYPES, DINOSAURS, layerOf, type DinosaurType } from '../blocks/dinosaurs';
import { typeOf } from '../blocks/placed';
import { cellsOf } from '../blocks/space';
import { createSpellingRound } from '../engine/round';
import { daDK } from '../i18n/da-DK';
import type { BlockMap } from '../types';
import { createNest, EGG_QUESTIONS, LAY_GAP_MS, MAX_LAY_MS, MIN_LAY_MS, useEggStore } from './eggs';
import { currentBuilds, useGameStore } from './gameStore';
import { fromKey, isSamePlate, toKey } from './grid';
import { herd } from './herd';
import { applySave, parseSave, serializeGame } from './persistence';
import { DEFAULT_SETTINGS } from './settings';
import { getWorld } from './world';

const game = () => useGameStore.getState();
const eggsIn = (blocks: BlockMap) => Object.keys(blocks).filter((key) => layerOf(typeOf(blocks[key]!)));

function start(blocks: BlockMap) {
  herd.reset();
  useGameStore.setState({
    builds: [{ id: 1, blocks: {} }], currentBuildId: 1, blocks, town: [], isTown: false, inventory: 20, mode: 'build',
    selectedBlock: 'wood', settings: DEFAULT_SETTINGS, ownedPacks: [], lastTurnable: null,
  });
  sync();
}
const sync = () => herd.sync(getWorld().blocks, `${game().currentBuildId}/${game().isTown}`, 0, getWorld().isOnPlate);
beforeEach(() => start({}));

const [trex, none] = [new Set<DinosaurType>(['trex']), new Set<DinosaurType>()];

test.each([[0, MIN_LAY_MS], [0.5, 90_000], [1, MAX_LAY_MS]])('a dinosaur lays between one and two minutes after it has no egg (%f)', (chance, wait) => {
  const { due } = createNest(() => chance);
  expect(due(trex, none, 1000)).toEqual([]);
  expect(due(trex, none, 999 + wait)).toEqual([]);
  expect(due(trex, none, 1000 + wait)).toEqual(['trex']);
  // The time starts again when the egg is gone, or the dinosaur has been away.
  expect(due(trex, trex, 10 * wait)).toEqual([]);
  expect(due(trex, none, 11 * wait)).toEqual([]);
  expect(due(trex, none, 12 * wait - 1)).toEqual([]);
  expect(due(trex, none, 12 * wait)).toEqual(['trex']);
  expect(due(none, none, 13 * wait)).toEqual([]);
  expect(due(trex, none, 14 * wait)).toEqual([]);
});

test('eggs of all kinds come one at a time, with a pause between them', () => {
  for (let round = 0; round < 200; round++) {
    // Every tenth time, all of them want to lay at the same moment.
    const nest = createNest(round % 10 === 0 ? () => 0.5 : Math.random);
    const laid = new Map<DinosaurType, number>();
    for (let now = 0; now <= MAX_LAY_MS + 4 * LAY_GAP_MS; now += 1000) {
      const [type] = nest.due(new Set(DINOSAUR_TYPES), new Set(laid.keys()), now);
      if (!type) continue;
      nest.laid(now);
      laid.set(type, now);
    }
    const times = [...laid.values()];
    expect(times).toHaveLength(DINOSAUR_TYPES.length);
    expect(times[0]).toBeGreaterThanOrEqual(MIN_LAY_MS);
    times.slice(1).forEach((time, i) => expect(time - times[i]!).toBeGreaterThanOrEqual(LAY_GAP_MS));
  }
});

test.each(DINOSAUR_TYPES)('%s lays its egg beside it, and a little one comes out', (type) => {
  start({ '8,0,8': `${type}:1` });
  expect(game().layEgg(type, null)).toBe(true);
  const [key] = eggsIn(game().blocks);
  expect(game().blocks[key!]).toBe(DINOSAURS[type].egg);
  const egg = fromKey(key!);
  expect(cellsOf(type, 1, { x: 8, y: 0, z: 8 }).some(({ x, y, z }) => y === 0 && Math.abs(x - egg.x) + Math.abs(z - egg.z) === 1)).toBe(true);
  expect(game().inventory).toBe(20);
  applySave(parseSave(serializeGame())!);
  expect(eggsIn(game().blocks)).toEqual([key]);
  sync();
  game().hatchEgg(key!);
  expect(game().blocks).toEqual({ '8,0,8': `${type}:1`, [key!]: DINOSAURS[type].baby });
  // Only eggs hatch.
  game().hatchEgg('8,0,8');
  expect(Object.keys(game().blocks)).toHaveLength(2);
});

test('an egg stays inside the fence, on its level, and away from the child', () => {
  const pen: BlockMap = { '5,0,5': 'trex' };
  for (let x = 4; x <= 6; x++) for (let z = 3; z <= 7; z++) if (x !== 5 || z === 3 || z === 7) pen[`${x},0,${z}`] = 'bars';
  start(pen);
  expect(game().layEgg('trex', { x: 5.5, y: 1.5, z: 6.5 })).toBe(false);
  expect(game().layEgg('trex', null)).toBe(true);
  expect(eggsIn(game().blocks)).toEqual(['5,0,6']);

  // On a platform that is only as big as the dinosaur there is no room at all.
  start({ '5,0,5': 'wood', '5,0,4': 'wood', '5,1,5': 'trex' });
  expect(game().layEgg('trex', null)).toBe(false);
});

test('eggs are worth nothing, and drop when the block under them is removed', () => {
  start({ '5,0,5': 'wood', '5,1,5': 'trexegg' });
  expect(game().breakBlock({ x: 5, y: 0, z: 5 })).toBe(true);
  expect(game().blocks).toEqual({ '5,0,5': 'trexegg' });
  expect(game().inventory).toBe(21);
  expect(game().breakBlock({ x: 5, y: 0, z: 5 })).toBe(true);
  expect(game().inventory).toBe(21);
  start({ '5,0,5': 'wood', '6,0,5': 'trexegg' });
  game().clearWorld();
  expect(game().inventory).toBe(21);
});

test('in the town, an egg is on the plate of its dinosaur, also when animals have walked off', () => {
  start({ '15,0,8': 'triceratops:1' });
  useGameStore.setState({ builds: [{ id: 1, blocks: game().blocks }, { id: 2, blocks: { '3,0,3': 'wood' } }] });
  game().enterTown();
  sync();
  let now = 0;
  for (let round = 0; round < 60; round++) {
    for (let i = 0; i < 40; i++) herd.tick((now += 500), null);
    const { blocks, homes } = herd.living(getWorld().blocks);
    const parent = Object.keys(blocks).find((key) => typeOf(blocks[key]!) === 'triceratops')!;
    expect(homes.size).toBe(1);
    if (!game().layEgg('triceratops', null)) continue;
    sync();
    const [egg] = eggsIn(getWorld().blocks);
    expect(isSamePlate(fromKey(egg!), fromKey(parent))).toBe(true);
    expect(currentBuilds(game()).flatMap((build) => Object.values(build.blocks)).map(typeOf).sort()).toEqual(['triceratops', 'triceratopsegg', 'wood']);
    game().breakBlock(fromKey(egg!));
    sync();
  }
  expect(game().inventory).toBe(20);
});

test('five different spelling questions, and a new egg starts from the first', () => {
  for (const maxWordLength of [3, 5] as const) {
    for (let i = 0; i < 300; i++) {
      const settings = { ...DEFAULT_SETTINGS, spelling: { ...DEFAULT_SETTINGS.spelling, maxWordLength } };
      const round = createSpellingRound(EGG_QUESTIONS, settings, daDK);
      expect(new Set(round.map(({ id }) => id)).size).toBe(EGG_QUESTIONS);
      expect(round.every(({ kind }) => (settings.spelling.kinds as readonly string[]).includes(kind))).toBe(true);
    }
  }
  const { solve, announce } = useEggStore.getState();
  announce('trex');
  solve('trex');
  solve('trex');
  expect(useEggStore.getState().solved.trex).toBe(2);
  announce('trex');
  expect(useEggStore.getState().solved.trex).toBe(0);
});

test('babies do not count as dinosaurs that lay eggs', () => {
  expect(DINOSAUR_TYPES).toHaveLength(4);
  start({ '8,0,8': 'babytrex' });
  expect(game().layEgg('trex', null)).toBe(false);
  expect(toKey({ x: 8, y: 0, z: 8 }) in game().blocks).toBe(true);
});
