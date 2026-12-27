import { herd } from './herd';
import { BLOCK_TYPES, type BlockMap, type BlockType, type Build, type Coordinates, type GameSettings, type PlacedBlock, type Town } from '../types';
import { availableBlocks, isTurnable, PACK_IDS, traitsOf, type PackId } from '../blocks/catalog';
import { ghostsOf, GUIDE_IDS } from '../blocks/guides';
import { typeOf } from '../blocks/placed';
import { currentBuilds, settledGame, STARTING_BLOCKS, usableBlock, useGameStore } from './gameStore';
import { fromKey, isGroundCell, isInBounds, toKey } from './grid';
import { parseSettings } from './settings';
import { TOWN_COLUMNS, TOWN_ROWS } from './town';

export const SAVE_KEY = 'learning-app:save';
/** Keeps the last save that was unreadable or from an older version, so it can still be rescued. */
export const BACKUP_KEY = 'learning-app:save-backup';
const SAVE_DELAY_MS = 300;

/** How often the places of the animals are saved. */
const ANIMALS_MS = 5000;

/** Also the content of a backup file. Version 1 had a single `blocks` map instead of builds. */
export interface SaveState {
  schemaVersion: 2;
  builds: Build[];
  currentBuildId: number;
  inventory: number;
  selectedBlock: BlockType;
  settings: GameSettings;
  /** Missing in saves from before the shop existed. */
  ownedPacks: PackId[];
  /** Missing in saves from before the town existed. */
  town: Town;
  /** Whether the game was closed in the town. Missing in saves from before it could be built on. */
  isTown: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isBlockType = (value: unknown): value is BlockType => BLOCK_TYPES.includes(value as BlockType);

/** Accepts "stairs:1" to "stairs:3", but only for blocks that can be turned. */
function isPlacedBlock(value: unknown): value is PlacedBlock {
  if (typeof value !== 'string') return false;
  const [type, turn] = value.split(/:(?=[1-3]$)/);
  return isBlockType(type) && (turn === undefined || isTurnable(type));
}

/** Floor tiles belong on the ground, and everything else above it. */
const fits = (block: PlacedBlock, cell: Coordinates) =>
  traitsOf(typeOf(block)).isTile ? isGroundCell(cell) : isInBounds(cell);

function parseTown(value: unknown, builds: Build[]): Town {
  if (!Array.isArray(value)) return [];
  const town: Town = value.slice(0, TOWN_COLUMNS * TOWN_ROWS);
  return town.map((id, plot) => (builds.some((build) => build.id === id) && town.indexOf(id) === plot ? id : null));
}

function parseBlocks(value: Record<string, unknown>): BlockMap {
  const blocks: BlockMap = {};
  for (const [key, block] of Object.entries(value)) {
    const cell = fromKey(key);
    // The round trip rejects anything that is not exactly three whole numbers.
    if (isPlacedBlock(block) && fits(block, cell) && /^\d+,(-1|\d+),\d+$/.test(key) && toKey(cell) === key) blocks[key] = block;
  }
  return blocks;
}

function parseBuilds(value: unknown[]): Build[] {
  const builds: Build[] = [];
  for (const item of value) {
    if (!isRecord(item) || !isRecord(item.blocks)) continue;
    const isUsable = Number.isSafeInteger(item.id) && (item.id as number) > 0 && builds.every(({ id }) => id !== item.id);
    const id = isUsable ? (item.id as number) : Math.max(0, ...builds.map((build) => build.id)) + 1;
    const blocks = parseBlocks(item.blocks);
    const guide = GUIDE_IDS.find((name) => name === item.guide);
    // A model that has nothing left to build is an ordinary build.
    const isOpen = Object.keys(ghostsOf(guide, blocks)).length > 0;
    builds.push(isOpen ? { id, blocks, guide } : { id, blocks });
  }
  return builds;
}

/** Returns null if the text is not a save this version understands. Skips single damaged entries. */
export function parseSave(text: string): SaveState | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;

  let builds: Build[];
  if (data.schemaVersion === 1 && isRecord(data.blocks)) builds = [{ id: 1, blocks: parseBlocks(data.blocks) }];
  else if (data.schemaVersion === 2 && Array.isArray(data.builds)) builds = parseBuilds(data.builds);
  else return null;
  if (builds.length === 0) builds = [{ id: 1, blocks: {} }];

  const { inventory, selectedBlock, currentBuildId, ownedPacks: saved } = data;
  const ownedPacks = PACK_IDS.filter((id) => Array.isArray(saved) && saved.includes(id));
  const settings = parseSettings(data.settings);
  const canUse = isBlockType(selectedBlock) && availableBlocks(ownedPacks, settings.creativeMode).includes(selectedBlock);
  return {
    schemaVersion: 2,
    builds,
    currentBuildId: (builds.find(({ id }) => id === currentBuildId) ?? builds[0]!).id,
    inventory: Number.isSafeInteger(inventory) && (inventory as number) >= 0 ? (inventory as number) : STARTING_BLOCKS,
    selectedBlock: canUse ? selectedBlock : 'grass',
    settings,
    ownedPacks,
    town: parseTown(data.town, builds),
    isTown: data.isTown === true,
  };
}

/** Replaces the whole game with a save. */
export function applySave({ schemaVersion: _version, ...save }: SaveState) {
  const { blocks } = save.builds.find(({ id }) => id === save.currentBuildId)!;
  herd.reset();
  useGameStore.setState({ ...save, blocks, lastTurnable: null });
  // Makes sure that every build has a plot.
  if (save.isTown) useGameStore.getState().enterTown();
  useGameStore.setState({ selectedBlock: usableBlock(useGameStore.getState()) });
}

export function serializeGame(): string {
  const state = settledGame(useGameStore.getState());
  const save: SaveState = {
    schemaVersion: 2,
    builds: currentBuilds(state),
    currentBuildId: state.currentBuildId,
    inventory: state.inventory,
    selectedBlock: state.selectedBlock,
    settings: state.settings,
    ownedPacks: state.ownedPacks,
    town: state.town,
    isTown: state.isTown,
  };
  return JSON.stringify(save);
}

/** Restores the last session. Returns false if there was nothing usable to restore. */
export function loadGame(storage: Storage): boolean {
  try {
    const text = storage.getItem(SAVE_KEY);
    if (text === null) return false;
    const save = parseSave(text);
    if (!save || !text.includes('"schemaVersion":2')) {
      try {
        storage.setItem(BACKUP_KEY, text);
      } catch {
        // No room for a copy. Loading the save matters more.
      }
    }
    if (!save) return false;
    applySave(save);
    return true;
  } catch {
    return false;
  }
}

export function saveGame(storage: Storage, text = serializeGame()) {
  try {
    storage.setItem(SAVE_KEY, text);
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
  let last = serializeGame();
  const flush = () => {
    window.clearTimeout(timer);
    const text = serializeGame();
    // Another tab may have saved since, so never write without a change here.
    if (text === last) return;
    last = text;
    saveGame(storage, text);
  };
  // Animals walk around without telling anyone.
  window.setInterval(() => document.hidden || flush(), ANIMALS_MS);
  const saved = ['blocks', 'builds', 'currentBuildId', 'inventory', 'selectedBlock', 'settings', 'ownedPacks', 'town'] as const;
  useGameStore.subscribe((now, before) => {
    if (saved.every((key) => now[key] === before[key])) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(flush, SAVE_DELAY_MS);
  });
  // Phones often close an app without warning once it is hidden.
  document.addEventListener('visibilitychange', () => document.hidden && flush());
  window.addEventListener('pagehide', flush);

  // Ask the browser not to clear the save when the phone runs low on space.
  void navigator.storage?.persist?.().catch(() => {});
}
