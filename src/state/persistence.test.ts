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
  store.updateSettings({ math: { maxNumber: 20, allowSubtraction: false } });
  saveGame(storage);
  reset();
  expect(loadGame(storage)).toBe(true);
  expect(useGameStore.getState()).toMatchObject({
    blocks: { '1,0,15': 'brick', '1,1,15': 'brick' },
    inventory: STARTING_BLOCKS + 6,
    selectedBlock: 'brick',
    settings: { ...DEFAULT_SETTINGS, math: { maxNumber: 20, allowSubtraction: false } },
  });
});

test('a first visit starts fresh', () => {
  expect(loadGame(fakeStorage())).toBe(false);
  expect(useGameStore.getState().inventory).toBe(STARTING_BLOCKS);
});

test.each(['{broken', 'null', '[]', '{"schemaVersion":99,"blocks":{}}'])('keeps a copy of unreadable save %s', (text) => {
  const storage = fakeStorage({ [SAVE_KEY]: text });
  expect(loadGame(storage)).toBe(false);
  expect(storage.getItem(BACKUP_KEY)).toBe(text);
  expect(useGameStore.getState().inventory).toBe(STARTING_BLOCKS);
});

test('damaged entries are skipped and the rest is kept', () => {
  const save = parseSave(
    JSON.stringify({
      schemaVersion: 1,
      blocks: { '1,0,1': 'wood', '99,0,1': 'wood', '1,0': 'wood', 'a,b,c': 'wood', '1.5,0,1': 'wood', '2,0,1': 'lava' },
      inventory: -4,
    }),
  );
  expect(save).toEqual({
    schemaVersion: 1,
    blocks: { '1,0,1': 'wood' },
    inventory: STARTING_BLOCKS,
    selectedBlock: 'grass',
    settings: DEFAULT_SETTINGS,
  });
});

test('damaged settings fall back one by one', () => {
  const settings = { creativeMode: 'yes', math: { maxNumber: 1000, allowSubtraction: false }, spelling: null };
  expect(parseSave(JSON.stringify({ schemaVersion: 1, blocks: {}, settings }))?.settings).toEqual({
    ...DEFAULT_SETTINGS,
    math: { maxNumber: 10, allowSubtraction: false },
  });
});

test('blocked storage does not break the game', () => {
  const blocked = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('full'); },
  } as unknown as Storage;
  expect(loadGame(blocked)).toBe(false);
  expect(() => saveGame(blocked)).not.toThrow();
});
