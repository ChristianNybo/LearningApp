import { create } from 'zustand';
import type { BlockMap, BlockType, Build, Coordinates, GameSettings, InteractionMode } from '../types';
import { availableBlocks, PACKS, STARTER_BLOCKS, type PackId } from '../blocks/catalog';
import { isInBounds, toKey } from './grid';
import { DEFAULT_SETTINGS } from './settings';

export const STARTING_BLOCKS = 20;
export const MAX_BUILDS = 30;

interface GameState {
  /** The build that is open. */
  blocks: BlockMap;
  /** Every build. The entry for the open one is out of date, so read them with `currentBuilds`. */
  builds: Build[];
  currentBuildId: number;
  /** Single shared pool that every block type spends from. */
  inventory: number;
  mode: InteractionMode;
  selectedBlock: BlockType;
  settings: GameSettings;
  /** Block packs bought in the shop. */
  ownedPacks: PackId[];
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
  /** Pays for a pack once and picks its first block. Returns false if it is owned or too expensive. */
  buyPack: (id: PackId) => boolean;
  updateSettings: (changes: Partial<GameSettings>) => void;
  /** Removes every placed block and returns them all to the pool. */
  clearWorld: () => void;
  /** Puts the open build away and starts an empty one. An empty build is simply reused. */
  startNewBuild: () => void;
  openBuild: (id: number) => void;
  /** Removes a build and returns its blocks to the pool. */
  deleteBuild: (id: number) => void;
}

/** All builds, with the open one as it looks right now. */
export const currentBuilds = ({
  builds,
  blocks,
  currentBuildId,
}: Pick<GameState, 'builds' | 'blocks' | 'currentBuildId'>): Build[] =>
  builds.map((build) => (build.id === currentBuildId ? { ...build, blocks } : build));

const nextId = (builds: Build[]) => Math.max(0, ...builds.map(({ id }) => id)) + 1;

export const useGameStore = create<GameState>()((set, get) => ({
  blocks: {},
  builds: [{ id: 1, blocks: {} }],
  currentBuildId: 1,
  inventory: STARTING_BLOCKS,
  mode: 'build',
  selectedBlock: 'grass',
  settings: DEFAULT_SETTINGS,
  ownedPacks: [],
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

  buyPack: (id) => {
    const { inventory, ownedPacks } = get();
    const pack = PACKS.find((item) => item.id === id);
    if (!pack || ownedPacks.includes(id) || inventory < pack.price) return false;
    set({
      inventory: inventory - pack.price,
      ownedPacks: [...ownedPacks, id],
      selectedBlock: pack.blocks[0]!,
      mode: 'build',
    });
    return true;
  },

  updateSettings: (changes) => {
    const { settings: before, ownedPacks, selectedBlock } = get();
    const settings = { ...before, ...changes };
    // Turning off unlimited blocks takes away packs that were never bought.
    const canKeep = availableBlocks(ownedPacks, settings.creativeMode).includes(selectedBlock);
    set({ settings, selectedBlock: canKeep ? selectedBlock : STARTER_BLOCKS[0]! });
  },

  clearWorld: () => {
    const { blocks, inventory, settings } = get();
    const refund = settings.creativeMode ? 0 : Object.keys(blocks).length;
    set({ blocks: {}, inventory: inventory + refund });
  },

  startNewBuild: () => {
    const builds = currentBuilds(get());
    const empty = builds.find(({ blocks }) => Object.keys(blocks).length === 0);
    if (empty) {
      set({ builds, currentBuildId: empty.id, blocks: empty.blocks });
    } else if (builds.length < MAX_BUILDS) {
      const build: Build = { id: nextId(builds), blocks: {} };
      set({ builds: [...builds, build], currentBuildId: build.id, blocks: build.blocks });
    }
  },

  openBuild: (id) => {
    const builds = currentBuilds(get());
    const build = builds.find((item) => item.id === id);
    if (build) set({ builds, currentBuildId: id, blocks: build.blocks });
  },

  deleteBuild: (id) => {
    const { inventory, settings, currentBuildId } = get();
    const builds = currentBuilds(get());
    const removed = builds.find((build) => build.id === id);
    if (!removed) return;
    let rest = builds.filter((build) => build !== removed);
    if (rest.length === 0) rest = [{ id: 1, blocks: {} }];
    const open = rest.find((build) => build.id === currentBuildId) ?? rest[rest.length - 1]!;
    const refund = settings.creativeMode ? 0 : Object.keys(removed.blocks).length;
    set({ builds: rest, currentBuildId: open.id, blocks: open.blocks, inventory: inventory + refund });
  },
}));
