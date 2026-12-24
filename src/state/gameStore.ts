import { create } from 'zustand';
import type { BlockMap, BlockType, Coordinates, GameSettings, InteractionMode } from '../types';
import { isInBounds, toKey } from './grid';
import { DEFAULT_SETTINGS } from './settings';

export const STARTING_BLOCKS = 20;

interface GameState {
  blocks: BlockMap;
  /** Single shared pool that every block type spends from. */
  inventory: number;
  mode: InteractionMode;
  selectedBlock: BlockType;
  settings: GameSettings;
  /** Counts attempts to build with an empty pool, so the HUD can react gently. */
  emptyPoolNudges: number;
  setMode: (mode: InteractionMode) => void;
  selectBlock: (type: BlockType) => void;
  /** Returns true if a block was placed. */
  placeBlock: (at: Coordinates) => boolean;
  /** Returns true if a block was removed. */
  breakBlock: (at: Coordinates) => boolean;
  /** Adds a reward to the shared pool. */
  addBlocks: (count: number) => void;
  updateSettings: (changes: Partial<GameSettings>) => void;
  /** Removes every placed block and returns them all to the pool. */
  clearWorld: () => void;
}

export const useGameStore = create<GameState>()((set, get) => ({
  blocks: {},
  inventory: STARTING_BLOCKS,
  mode: 'build',
  selectedBlock: 'grass',
  settings: DEFAULT_SETTINGS,
  emptyPoolNudges: 0,

  setMode: (mode) => set({ mode }),

  // Picking a block means the child wants to build with it.
  selectBlock: (selectedBlock) => set({ selectedBlock, mode: 'build' }),

  placeBlock: (at) => {
    const { blocks, inventory, selectedBlock, emptyPoolNudges, settings } = get();
    const key = toKey(at);
    if (!isInBounds(at) || blocks[key]) return false;
    if (!settings.creativeMode && inventory <= 0) {
      set({ emptyPoolNudges: emptyPoolNudges + 1 });
      return false;
    }
    set({ blocks: { ...blocks, [key]: selectedBlock }, inventory: settings.creativeMode ? inventory : inventory - 1 });
    return true;
  },

  breakBlock: (at) => {
    const { blocks, inventory, settings } = get();
    const key = toKey(at);
    if (!blocks[key]) return false;
    const { [key]: _removed, ...rest } = blocks;
    set({ blocks: rest, inventory: settings.creativeMode ? inventory : inventory + 1 });
    return true;
  },

  addBlocks: (count) => set({ inventory: get().inventory + count }),

  updateSettings: (changes) => set({ settings: { ...get().settings, ...changes } }),

  clearWorld: () => {
    const { blocks, inventory, settings } = get();
    const refund = settings.creativeMode ? 0 : Object.keys(blocks).length;
    set({ blocks: {}, inventory: inventory + refund });
  },
}));
