import { create } from 'zustand';
import type { BlockMap, BlockType, Build, Coordinates, GameSettings, InteractionMode, Town, Turn } from '../types';
import { availableBlocks, PACKS, STARTER_BLOCKS, isTurnable, traitsOf, type PackId } from '../blocks/catalog';
import { cellsOf, occupantOf } from '../blocks/space';
import { placed, turnOf, typeOf } from '../blocks/placed';
import { fromKey, isGroundCell, isInBounds, toKey } from './grid';
import { DEFAULT_SETTINGS } from './settings';
import { arrangeTown } from './town';

export const STARTING_BLOCKS = 20;
export const MAX_BUILDS = 30;

interface GameState {
  /** The build that is open. */
  blocks: BlockMap;
  /** Every build. The entry for the open one is out of date, so read them with `currentBuilds`. */
  builds: Build[];
  currentBuildId: number;
  town: Town;
  /** Single shared pool that every block type spends from. */
  inventory: number;
  mode: InteractionMode;
  selectedBlock: BlockType;
  settings: GameSettings;
  /** Block packs bought in the shop. */
  ownedPacks: PackId[];
  /** Cell of the last block that can be turned. Stairs and roofs beside it get the same direction. */
  lastTurnable: string | null;
  /** Counts attempts to build with an empty pool, so the HUD can react gently. */
  emptyPoolNudges: number;
  setMode: (mode: InteractionMode) => void;
  selectBlock: (type: BlockType) => void;
  /**
   * Returns true if a block was placed. `facing` is the way the child looks: stairs and roofs rise
   * that way, unless they are placed next to the last one, which they then line up with. Animals
   * look back at the child.
   */
  placeBlock: (at: Coordinates, facing?: Turn) => boolean;
  /** Turns the stairs, roof or animal that was placed last. Skips directions without room for it. */
  turnLast: () => void;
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
  /** Makes sure that every build has a plot. */
  settleTown: () => void;
  /** Lets two plots change places. Either can be empty. */
  swapPlots: (a: number, b: number) => void;
}

/** All builds, with the open one as it looks right now. */
export const currentBuilds = ({
  builds,
  blocks,
  currentBuildId,
}: Pick<GameState, 'builds' | 'blocks' | 'currentBuildId'>): Build[] =>
  builds.map((build) => (build.id === currentBuildId ? { ...build, blocks } : build));

/** The block at a cell, if it is one that can be turned. */
export function turnableAt(blocks: BlockMap, key: string | null) {
  const block = key === null ? undefined : blocks[key];
  return block !== undefined && isTurnable(typeOf(block)) ? block : undefined;
}

/** Whether there is room for a block. `ignore` is the cell of a block that is only being turned. */
function fits(blocks: BlockMap, type: BlockType, turn: Turn, at: Coordinates, ignore?: string) {
  const isOtherAnimal = (cell: Coordinates) => {
    const occupant = occupantOf(blocks, cell);
    return occupant !== null && occupant.key !== ignore && traitsOf(typeOf(occupant.block)).isAnimal === true;
  };
  return cellsOf(type, turn, at).every((cell) => {
    const occupant = occupantOf(blocks, cell);
    if (!isInBounds(cell) || (occupant !== null && occupant.key !== ignore)) return false;
    if (!traitsOf(type).isAnimal) return true;
    // Also looks above, because an animal can be put under one that stands on a ledge.
    return !isOtherAnimal({ ...cell, y: cell.y - 1 }) && !isOtherAnimal({ ...cell, y: cell.y + 1 });
  });
}

/** Also diagonally, so that a staircase keeps its direction. */
const isNextTo = (a: Coordinates, b: Coordinates) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z)) === 1;

const nextId = (builds: Build[]) => Math.max(0, ...builds.map(({ id }) => id)) + 1;

export const useGameStore = create<GameState>()((set, get) => ({
  blocks: {},
  builds: [{ id: 1, blocks: {} }],
  currentBuildId: 1,
  town: [],
  inventory: STARTING_BLOCKS,
  mode: 'build',
  selectedBlock: 'grass',
  settings: DEFAULT_SETTINGS,
  ownedPacks: [],
  lastTurnable: null,
  emptyPoolNudges: 0,

  setMode: (mode) => set({ mode }),

  // Picking a block means the child wants to build with it.
  selectBlock: (selectedBlock) => set({ selectedBlock, mode: 'build' }),

  placeBlock: (at, facing = 0) => {
    const { lastTurnable, blocks, inventory, selectedBlock, emptyPoolNudges, settings } = get();
    const key = toKey(at);
    const { shape, isTile } = traitsOf(selectedBlock);
    // A floor tile can be swapped for another kind, which costs nothing extra.
    const isSwap = isTile === true && blocks[key] !== undefined && blocks[key] !== selectedBlock;
    if (!(isTile ? isGroundCell(at) : isInBounds(at)) || (occupantOf(blocks, at) && !isSwap)) return false;
    const isFree = settings.creativeMode || isSwap;
    if (!isFree && inventory <= 0) {
      set({ emptyPoolNudges: emptyPoolNudges + 1 });
      return false;
    }
    const last = turnableAt(blocks, lastTurnable);
    const wanted = shape && last && isNextTo(at, fromKey(lastTurnable!)) ? turnOf(last) : facing;
    // A large animal near a wall or the edge looks another way if that gives it room.
    const turn = ([0, 1, 3, 2] as const)
      .map((more) => ((wanted + more) % 4) as Turn)
      .find((option) => isTile || fits(blocks, selectedBlock, option, at));
    if (turn === undefined) return false;
    set({
      blocks: { ...blocks, [key]: isTurnable(selectedBlock) ? placed(selectedBlock, turn) : selectedBlock },
      inventory: isFree ? inventory : inventory - 1,
      lastTurnable: isTurnable(selectedBlock) ? key : lastTurnable,
    });
    return true;
  },

  turnLast: () => {
    const { blocks, lastTurnable } = get();
    const last = turnableAt(blocks, lastTurnable);
    if (!last) return;
    const type = typeOf(last);
    const turn = [1, 2, 3]
      .map((more) => ((turnOf(last) + more) % 4) as Turn)
      .find((option) => fits(blocks, type, option, fromKey(lastTurnable!), lastTurnable!));
    if (turn === undefined) return;
    set({ blocks: { ...blocks, [lastTurnable!]: placed(type, turn) } });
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
    const { town } = get();
    const builds = currentBuilds(get());
    const empty = builds.find(({ blocks }) => Object.keys(blocks).length === 0);
    if (empty) {
      set({
        builds,
        currentBuildId: empty.id,
        blocks: empty.blocks,
        town: arrangeTown(town, builds, empty.id),
        lastTurnable: null,
      });
    } else if (builds.length < MAX_BUILDS) {
      const build: Build = { id: nextId(builds), blocks: {} };
      const all = [...builds, build];
      set({
        builds: all,
        currentBuildId: build.id,
        blocks: build.blocks,
        town: arrangeTown(town, all, build.id),
        lastTurnable: null,
      });
    }
  },

  openBuild: (id) => {
    const builds = currentBuilds(get());
    const build = builds.find((item) => item.id === id);
    if (build) set({ builds, currentBuildId: id, blocks: build.blocks, lastTurnable: null });
  },

  deleteBuild: (id) => {
    const { inventory, settings, currentBuildId, town } = get();
    const builds = currentBuilds(get());
    const removed = builds.find((build) => build.id === id);
    if (!removed) return;
    let rest = builds.filter((build) => build !== removed);
    if (rest.length === 0) rest = [{ id: 1, blocks: {} }];
    const open = rest.find((build) => build.id === currentBuildId) ?? rest[rest.length - 1]!;
    const refund = settings.creativeMode ? 0 : Object.keys(removed.blocks).length;
    set({
      builds: rest,
      town: town.map((plot) => (plot === id ? null : plot)),
      currentBuildId: open.id,
      blocks: open.blocks,
      inventory: inventory + refund,
      lastTurnable: null,
    });
  },

  settleTown: () => set({ town: arrangeTown(get().town, currentBuilds(get()), get().currentBuildId) }),

  swapPlots: (a, b) => {
    const { town } = get();
    set({ town: town.map((id, plot) => (plot === a ? (town[b] ?? null) : plot === b ? (town[a] ?? null) : id)) });
  },
}));
