import { beforeEach, expect, test } from 'vitest';
import { STARTING_BLOCKS, useGameStore } from './gameStore';
import { DEFAULT_SETTINGS } from './settings';
import { BACKUP_KEY, loadGame, parseSave, SAVE_KEY, saveGame } from './persistence';

function fakeStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  } as Storage;
}
const reset = () => useGameStore.setState(useGameStore.getInitialState(), true);
beforeEach(reset);

test('a saved game comes back exactly', () => {
  const storage = fakeStorage();
  const store = useGameStore.getState();
  store.selectBlock('brick');
  store.placeBlock({ x: 1, y: 0, z: 15 });
  store.placeBlock({ x: 1, y: 1, z: 15 });
  store.addBlocks(8);
  store.updateSettings({ math: { maxNumber: 20, allowSubtraction: false, kinds: ['sum'] } });
  saveGame(storage);
  reset();
  expect(loadGame(storage)).toBe(true);
  expect(useGameStore.getState()).toMatchObject({
    blocks: { '1,0,15': 'brick', '1,1,15': 'brick' },
    inventory: STARTING_BLOCKS + 6,
    selectedBlock: 'brick',
    settings: { ...DEFAULT_SETTINGS, math: { maxNumber: 20, allowSubtraction: false, kinds: ['sum'] } },
  });
});

test('a first visit starts fresh', () => {
  expect(loadGame(fakeStorage())).toBe(false);
  expect(useGameStore.getState().inventory).toBe(STARTING_BLOCKS);
});

test.each(['{broken', 'null', '[]', '{"schemaVersion":99,"blocks":{}}',
  '{"schemaVersion":2}'])('keeps a copy of unreadable save %s', (text) => {
  const storage = fakeStorage({ [SAVE_KEY]: text });
  expect(loadGame(storage)).toBe(false);
  expect(storage.getItem(BACKUP_KEY)).toBe(text);
  expect(useGameStore.getState().inventory).toBe(STARTING_BLOCKS);
});

test('damaged entries are skipped and the rest is kept', () => {
  const save = parseSave(
    JSON.stringify({
      schemaVersion: 1,
      blocks: { '1,0,1': 'wood', '99,0,1': 'wood', '1,0': 'wood', 'a,b,c': 'wood', '1.5,0,1': 'wood', '2,0,1': 'plutonium' },
      inventory: -4,
    }),
  );
  expect(save).toEqual({
    schemaVersion: 2,
    builds: [{ id: 1, blocks: { '1,0,1': 'wood' } }],
    currentBuildId: 1,
    inventory: STARTING_BLOCKS,
    selectedBlock: 'grass',
    settings: DEFAULT_SETTINGS,
    ownedPacks: [],
    town: [],
    isTown: false,
  });
});

test('damaged settings fall back one by one', () => {
  const settings = { creativeMode: 'yes', math: { maxNumber: 1000, allowSubtraction: false }, spelling: null };
  expect(parseSave(JSON.stringify({ schemaVersion: 1, blocks: {}, settings }))?.settings).toEqual({
    ...DEFAULT_SETTINGS,
    math: { ...DEFAULT_SETTINGS.math, allowSubtraction: false },
  });
});

test('several builds are saved, including changes to the open one', () => {
  const storage = fakeStorage();
  const store = useGameStore.getState();
  store.placeBlock({ x: 1, y: 0, z: 1 });
  store.startNewBuild();
  store.placeBlock({ x: 2, y: 0, z: 2 });
  store.openBuild(1);
  store.placeBlock({ x: 3, y: 0, z: 3 });
  saveGame(storage);
  reset();
  expect(loadGame(storage)).toBe(true);
  expect(Object.keys(useGameStore.getState().blocks)).toEqual(['1,0,1', '3,0,3']);
  useGameStore.getState().openBuild(2);
  expect(Object.keys(useGameStore.getState().blocks)).toEqual(['2,0,2']);
});

test('a save from before there were several builds becomes the first one, and a copy is kept', () => {
  const text = '{"schemaVersion":1,"blocks":{"4,0,4":"brick"},"inventory":7,"selectedBlock":"brick"}';
  const storage = fakeStorage({ [SAVE_KEY]: text });
  expect(loadGame(storage)).toBe(true);
  expect(useGameStore.getState()).toMatchObject({ blocks: { '4,0,4': 'brick' }, currentBuildId: 1, inventory: 7 });
  expect(storage.getItem(BACKUP_KEY)).toBe(text);
});

test('builds with damaged numbers still get unique ones', () => {
  const builds = [{ id: 2, blocks: {} }, { id: 2, blocks: { '1,0,1': 'wood' } }, { id: 'x', blocks: {} }, 'junk'];
  const save = parseSave(JSON.stringify({ schemaVersion: 2, builds, currentBuildId: 50 }));
  expect(save?.builds.map(({ id }) => id)).toEqual([2, 3, 4]);
  expect(save?.currentBuildId).toBe(2);
});

test('bought packs are saved, and unknown ones are ignored', () => {
  const storage = fakeStorage();
  useGameStore.getState().buyPack('garden');
  saveGame(storage);
  reset();
  loadGame(storage);
  expect(useGameStore.getState()).toMatchObject({ ownedPacks: ['garden'], selectedBlock: 'flower', inventory: 4 });
  const odd = { schemaVersion: 2, builds: [], ownedPacks: ['garden', 'yacht'], selectedBlock: 'gold' };
  expect(parseSave(JSON.stringify(odd))).toMatchObject({ ownedPacks: ['garden'], selectedBlock: 'grass' });
});

test('the older spelling choice is carried over', () => {
  const kindsFor = (spelling: object) =>
    parseSave(JSON.stringify({ schemaVersion: 2, builds: [], settings: { spelling } }))?.settings.spelling.kinds;
  expect(kindsFor({ mode: 'missing-letter' })).toEqual(['first-letter']);
  expect(kindsFor({ mode: 'mixed' })).toEqual(DEFAULT_SETTINGS.spelling.kinds);
  expect(kindsFor({ mode: 'mixed', kinds: ['find-letter', 'juggling'] })).toEqual(['find-letter']);
  expect(kindsFor({ kinds: [] })).toEqual(DEFAULT_SETTINGS.spelling.kinds);
});

test('turned blocks keep their direction, and impossible turns are skipped', () => {
  const blocks = { '1,0,1': 'woodstairs:3', '2,0,1': 'redslope', '3,0,1': 'wood:1', '4,0,1': 'woodstairs:4', '5,0,1': 'woodstairs:' };
  const save = parseSave(JSON.stringify({ schemaVersion: 2, builds: [{ id: 1, blocks }] }));
  expect(save?.builds[0]?.blocks).toEqual({ '1,0,1': 'woodstairs:3', '2,0,1': 'redslope' });
});

test('floor tiles are only kept on the ground, and other blocks only above it', () => {
  const blocks = { '1,-1,1': 'road', '2,0,1': 'road', '3,-1,1': 'wood', '4,-2,1': 'road', '16,-1,1': 'road' };
  const save = parseSave(JSON.stringify({ schemaVersion: 2, builds: [{ id: 1, blocks }] }));
  expect(save?.builds[0]?.blocks).toEqual({ '1,-1,1': 'road' });
});

test('the town is saved, without plots that make no sense', () => {
  const storage = fakeStorage();
  const store = useGameStore.getState();
  store.placeBlock({ x: 1, y: 0, z: 1 });
  store.startNewBuild();
  store.swapPlots(1, 6);
  saveGame(storage);
  const { town } = useGameStore.getState();
  expect(town.indexOf(2)).toBe(6);
  reset();
  loadGame(storage);
  expect(useGameStore.getState().town).toEqual(town);
  const builds = [{ id: 1, blocks: {} }, { id: 2, blocks: {} }];
  const odd = { schemaVersion: 2, builds, town: [2, 2, 'x', 9, 1] };
  expect(parseSave(JSON.stringify(odd))?.town).toEqual([2, null, null, null, 1]);
});

test('the first pack of animals has to be bought again, but animals that are placed stay', () => {
  const blocks = { '1,0,1': 'elephant:1', '6,0,6': 'pig' };
  const old = { schemaVersion: 2, builds: [{ id: 1, blocks }], inventory: 9, selectedBlock: 'lion', ownedPacks: ['zoo', 'animals'] };
  const save = parseSave(JSON.stringify(old));
  expect(save?.builds[0]?.blocks).toEqual(blocks);
  expect(save).toMatchObject({ ownedPacks: ['zoo'], selectedBlock: 'grass', inventory: 9 });
});

test('the language is kept, and Danish is used when it is missing or unknown', () => {
  const localeOf = (settings: unknown) => parseSave(JSON.stringify({ schemaVersion: 2, builds: [], settings }))?.settings.locale;
  expect(localeOf({ locale: 'de-DE' })).toBe('de-DE');
  expect(localeOf({ creativeMode: true })).toBe('da-DK');
  expect(localeOf({ locale: 'xx' })).toBe('da-DK');
});

test('blocked storage does not break the game', () => {
  const blocked = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('full'); },
  } as unknown as Storage;
  expect(loadGame(blocked)).toBe(false);
  expect(() => saveGame(blocked)).not.toThrow();
});
