import { BLOCK_TYPES, type BlockMap, type BlockType, type GameSettings } from '../types';
import { STARTING_BLOCKS, useGameStore } from './gameStore';
import { fromKey, isInBounds, toKey } from './grid';
import { parseSettings } from './settings';

export const SAVE_KEY = 'learning-app:save';
/** An unreadable save is moved here instead of being overwritten, so it can still be rescued. */
export const BACKUP_KEY = 'learning-app:save-backup';
const SAVE_DELAY_MS = 300;

export interface SaveStateV1 {
  schemaVersion: 1;
  blocks: BlockMap;
  inventory: number;
  selectedBlock: BlockType;
  /** Missing in saves from before the parent settings existed. */
  settings: GameSettings;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isBlockType = (value: unknown): value is BlockType => BLOCK_TYPES.includes(value as BlockType);

/** Returns null if the text is not a save this version understands. Skips single damaged entries. */
export function parseSave(text: string): SaveStateV1 | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  // Future schema versions are migrated here.
  if (!isRecord(data) || data.schemaVersion !== 1 || !isRecord(data.blocks)) return null;

  const blocks: BlockMap = {};
  for (const [key, type] of Object.entries(data.blocks)) {
    const cell = fromKey(key);
    // The round trip rejects anything that is not exactly three whole numbers.
    if (isBlockType(type) && isInBounds(cell) && /^\d+,\d+,\d+$/.test(key) && toKey(cell) === key) blocks[key] = type;
  }
  const { inventory, selectedBlock } = data;
  return {
    schemaVersion: 1,
    blocks,
    inventory: Number.isSafeInteger(inventory) && (inventory as number) >= 0 ? (inventory as number) : STARTING_BLOCKS,
    selectedBlock: isBlockType(selectedBlock) ? selectedBlock : 'grass',
    settings: parseSettings(data.settings),
  };
}

/** Restores the last session. Returns false if there was nothing usable to restore. */
export function loadGame(storage: Storage): boolean {
  try {
    const text = storage.getItem(SAVE_KEY);
    if (text === null) return false;
    const save = parseSave(text);
    if (!save) {
      storage.setItem(BACKUP_KEY, text);
      return false;
    }
    const { schemaVersion: _version, ...state } = save;
    useGameStore.setState(state);
    return true;
  } catch {
    return false;
  }
}

export function saveGame(storage: Storage) {
  const { blocks, inventory, selectedBlock, settings } = useGameStore.getState();
  const save: SaveStateV1 = { schemaVersion: 1, blocks, inventory, selectedBlock, settings };
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage is full or blocked. The game still works, it just cannot be saved.
  }
}

/** Restores the game, then saves shortly after each change and at once when the app is left. */
export function startPersistence() {
  let storage: Storage;
  try {
    storage = window.localStorage;
  } catch {
    return;
  }
  loadGame(storage);

  let timer: number | undefined;
  const flush = () => {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
    saveGame(storage);
  };
  useGameStore.subscribe((now, before) => {
    if (
      now.blocks === before.blocks &&
      now.inventory === before.inventory &&
      now.selectedBlock === before.selectedBlock &&
      now.settings === before.settings
    ) {
      return;
    }
    window.clearTimeout(timer);
    timer = window.setTimeout(flush, SAVE_DELAY_MS);
  });
  // Phones often close an app without warning once it is hidden.
  document.addEventListener('visibilitychange', () => document.hidden && flush());
  window.addEventListener('pagehide', flush);

  // Ask the browser not to clear the save when the phone runs low on space.
  void navigator.storage?.persist?.().catch(() => {});
}
