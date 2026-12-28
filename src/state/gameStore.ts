import { create } from 'zustand';
import type { BlockMap, BlockType, Build, Coordinates, GameSettings, InteractionMode, Town, Turn } from '../types';
import { availableBlocks, PACKS, STARTER_BLOCKS, isTurnable, traitsOf, type PackId } from '../blocks/catalog';
import { DINOSAURS, layerOf, type DinosaurType } from '../blocks/dinosaurs';
import { ghostsOf, GUIDES, openGhosts, typesIn, type GuideId } from '../blocks/guides';
import { occupantOf } from '../blocks/space';
import { placed, typeOf } from '../blocks/placed';
import { fromKey, GROUND_Y, isInBounds, toKey } from './grid';
import { herd } from './herd';
import { useHungerStore } from './hunger';
import { dropOnto, findSpot, nestBeside, turned, turnToFit, type IsInside } from './placement';
import { DEFAULT_SETTINGS } from './settings';
import { arrangeTown, isInWorld, nextFreePlot, saveTown, townWorld } from './town';

export const STARTING_BLOCKS = 20;
export const MAX_BUILDS = 30;

interface GameState {
  /** The build that is open. */
  blocks: BlockMap;
  /** Every build. The entry for the open one is out of date, so read them with `currentBuilds`. */
  builds: Build[];
  currentBuildId: number;
  town: Town;
  /** True while all builds are shown, and built on, together. */
  isTown: boolean;
  /** Single shared pool that every block type spends from. */
  inventory: number;
  mode: InteractionMode;
  selectedBlock: BlockType;
  settings: GameSettings;
  /** Block packs bought in the shop. */
  ownedPacks: PackId[];
  /** A new object each time something is built or removed, so that sounds can follow. */
  lastEdit: { isRemoval: boolean } | null;
  /** Cell in the shown world of the last block that can be turned. Stairs and roofs beside it get the same direction. */
  lastTurnable: string | null;
  /** The last tap that did not fit the model: the block that belongs there, or null beside the model. */
  guideMiss: { type: BlockType | null } | null;
  /** The model that was finished last. A new object each time. */
  guideDone: { guide: GuideId } | null;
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
  /** Removes what is in a cell right now. Returns true if a block was removed. */
  breakBlock: (at: Coordinates) => boolean;
  /** Adds a reward to the shared pool. */
  addBlocks: (count: number) => void;
  /** A dinosaur of this kind lays an egg beside it. Returns false if none of them has room. */
  layEgg: (type: DinosaurType, child: Coordinates | null) => boolean;
  /** Puts the little dinosaur in the place of its egg. */
  hatchEgg: (key: string) => void;
  /** Pays for a pack once and picks its first block. Returns false if it is owned or too expensive. */
  buyPack: (id: PackId) => boolean;
  updateSettings: (changes: Partial<GameSettings>) => void;
  /** Removes every placed block and returns them all to the pool. */
  clearWorld: () => void;
  /** Puts the open build away and starts an empty one. An empty build is simply reused. */
  startNewBuild: () => void;
  /** Like a new build, but with a model to build after. */
  startGuide: (guide: GuideId) => void;
  /** Tells the child where to tap. */
  missGuide: () => void;
  openBuild: (id: number) => void;
  /** Removes a build and returns its blocks to the pool. */
  deleteBuild: (id: number) => void;
  /** Gives every animal its place in the game state where it is now. */
  settleAnimals: () => void;
  /** Shows all builds together, each on its own plot. */
  enterTown: () => void;
  /** Adds an empty plate to the town, on a free plot of choice or on the next one. */
  addPlate: (plot?: number) => void;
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

/** What the child gets back for some blocks. Eggs are laid for free, so they are worth nothing. */
export const valueOf = (blocks: BlockMap) => Object.values(blocks).filter((block) => layerOf(typeOf(block)) === null).length;

const nextId = (builds: Build[]) => Math.max(0, ...builds.map(({ id }) => id)) + 1;

export const isEmpty = ({ blocks, guide }: Build) => !guide && Object.keys(blocks).length === 0;

/** The model on the open plate. In the town, nothing is built on models. */
export const guideOf = ({ builds, currentBuildId, isTown }: Pick<GameState, 'builds' | 'currentBuildId' | 'isTown'>) =>
  isTown ? undefined : builds.find(({ id }) => id === currentBuildId)?.guide;

/** Keeps the chosen block if it can be used here, and otherwise picks one that can. Models lend blocks from every pack. */
export function usableBlock(state: GameState): BlockType {
  const guide = guideOf(state);
  const usable = guide ? typesIn(openGhosts(ghostsOf(guide, state.blocks))) : availableBlocks(state.ownedPacks, state.settings.creativeMode);
  const all = guide ? typesIn(GUIDES[guide]) : usable;
  return all.includes(state.selectedBlock) ? state.selectedBlock : (usable[0] ?? STARTER_BLOCKS[0]!);
}

/** An empty build without a plot, which can be used before starting another. */
const spareBuild = (builds: Build[], town: Town) => builds.find((build) => isEmpty(build) && !town.includes(build.id));

/** Whether there is room for another empty plate in the town. */
export const canAddPlate = (builds: Build[], town: Town) =>
  nextFreePlot(town) !== null && (builds.length < MAX_BUILDS || spareBuild(builds, town) !== undefined);

/** Finds or adds an empty build, and returns its id. */
function startBuild(builds: Build[], town: Town) {
  const spare = spareBuild(builds, town);
  if (spare) return spare.id;
  const id = nextId(builds);
  builds.push({ id, blocks: {} });
  return id;
}

/** What can be built on right now: one plate, or the whole town. */
interface Area {
  blocks: BlockMap;
  isInside: IsInside;
  /** The changes to the game when the blocks in this area become these. */
  save: (blocks: BlockMap) => Partial<GameState>;
}

export function areaOf(state: GameState): Area {
  if (!state.isTown) return { blocks: state.blocks, isInside: isInBounds, save: (blocks) => ({ blocks }) };
  const { town, currentBuildId } = state;
  const builds = currentBuilds(state);
  const world = townWorld(town, builds, currentBuildId);
  const canStart = builds.length < MAX_BUILDS || spareBuild(builds, town) !== undefined;
  return {
    blocks: world.blocks,
    isInside: (cell) => isInWorld(world, cell) && world.modelAt(cell) === null && (canStart || world.isOnPlate(cell)),
    save: (blocks) => {
      const saved = saveTown(world.blocks, blocks, { town, builds, currentBuildId }, startBuild);
      return { ...saved, blocks: saved.builds.find(({ id }) => id === currentBuildId)!.blocks };
    },
  };
}

/** The game with every animal where it is now. This is what gets saved. */
export function settledGame(state: GameState): GameState {
  const { blocks, save } = areaOf(state);
  const settled = herd.settled(blocks);
  return settled ? { ...state, ...save(settled.blocks) } : state;
}

export const useGameStore = create<GameState>()((set, get) => ({
  blocks: {},
  builds: [{ id: 1, blocks: {} }],
  currentBuildId: 1,
  town: [],
  isTown: false,
  inventory: STARTING_BLOCKS,
  mode: 'build',
  selectedBlock: 'grass',
  settings: DEFAULT_SETTINGS,
  ownedPacks: [],
  lastEdit: null,
  lastTurnable: null,
  emptyPoolNudges: 0,
  guideMiss: null,
  guideDone: null,

  setMode: (mode) => set({ mode }),

  // Picking a block means the child wants to build with it.
  selectBlock: (selectedBlock) => set({ selectedBlock, mode: 'build', guideMiss: null }),

  placeBlock: (at, facing = 0) => {
    const guide = guideOf(get());
    if (guide) {
      const { blocks, builds, currentBuildId, inventory, selectedBlock, settings, emptyPoolNudges } = get();
      const key = toKey(at);
      const ghost = openGhosts(ghostsOf(guide, blocks))[key];
      if (!ghost) return false;
      if (typeOf(ghost) !== selectedBlock) {
        set({ guideMiss: { type: typeOf(ghost) } });
        return false;
      }
      if (!settings.creativeMode && inventory <= 0) {
        set({ emptyPoolNudges: emptyPoolNudges + 1 });
        return false;
      }
      const next = { ...blocks, [key]: ghost };
      const paid = { blocks: next, inventory: settings.creativeMode ? inventory : inventory - 1, lastEdit: { isRemoval: false }, guideMiss: null };
      if (Object.keys(ghostsOf(guide, next)).length > 0) {
        set(paid);
        return true;
      }
      // Finished, so from now on it is a build like any other.
      const free = builds.map(({ guide: old, ...build }) => (build.id === currentBuildId || !old ? build : { ...build, guide: old }));
      set({ ...paid, builds: free, guideDone: { guide } });
      set({ selectedBlock: usableBlock(get()) });
      return true;
    }
    const { lastTurnable, inventory, selectedBlock, emptyPoolNudges, settings } = get();
    const { blocks, isInside, save } = areaOf(get());
    const key = toKey(at);
    // Animals are in the way where they are now, not where they are saved.
    const { blocks: now } = herd.living(blocks);
    const { shape, isTile } = traitsOf(selectedBlock);
    // A floor tile can be swapped for another kind, which costs nothing extra.
    const isSwap = isTile === true && blocks[key] !== undefined && blocks[key] !== selectedBlock;
    if (isTile && at.y !== GROUND_Y) return false;
    if (!isInside(isTile ? { ...at, y: 0 } : at) || (occupantOf(now, at) && !isSwap)) return false;
    const isFree = settings.creativeMode || isSwap;
    if (!isFree && inventory <= 0) {
      set({ emptyPoolNudges: emptyPoolNudges + 1 });
      return false;
    }
    const wanted = shape ? turnToFit(blocks, shape, at, lastTurnable, facing) : facing;
    const found = isTile ? { at, turn: wanted } : findSpot(now, selectedBlock, wanted, at, isInside);
    if (!found) return false;
    const spot = toKey(found.at);
    set({
      ...save(herd.build(blocks, spot, isTurnable(selectedBlock) ? placed(selectedBlock, found.turn) : selectedBlock)),
      lastEdit: { isRemoval: false },
      inventory: isFree ? inventory : inventory - 1,
      lastTurnable: isTurnable(selectedBlock) ? spot : lastTurnable,
    });
    return true;
  },

  turnLast: () => {
    const { lastTurnable } = get();
    const { blocks, isInside, save } = areaOf(get());
    if (!turnableAt(blocks, lastTurnable)) return;
    const { blocks: now, homes } = herd.living(blocks);
    // An animal that has walked off is turned where it is, which also becomes its new home.
    const key = [...homes].find(([, home]) => home === lastTurnable)?.[0] ?? lastTurnable!;
    const result = turned(now, key, isInside);
    if (!result) return;
    const { [lastTurnable!]: _turned, ...others } = blocks;
    herd.forget(lastTurnable!);
    set({
      ...save(herd.build(others, result.key, result.blocks[result.key]!)),
      lastEdit: { isRemoval: false },
      lastTurnable: result.key,
    });
  },

  breakBlock: (at) => {
    const { inventory, settings, lastTurnable } = get();
    const { blocks, isInside, save } = areaOf(get());
    const { blocks: now, homes } = herd.living(blocks);
    if (!now[toKey(at)] || (get().isTown && !isInside({ ...at, y: Math.max(0, at.y) }))) return false;
    const key = homes.get(toKey(at)) ?? toKey(at);
    const { [key]: _removed, ...rest } = blocks;
    const dropped = dropOnto(rest, fromKey(key), isInside);
    if (dropped) herd.rename(dropped.from, dropped.key);
    set({
      ...save(dropped?.blocks ?? rest),
      lastEdit: { isRemoval: true },
      inventory: settings.creativeMode ? inventory : inventory + valueOf({ [key]: blocks[key]! }),
      lastTurnable: dropped?.from === lastTurnable && dropped ? dropped.key : lastTurnable,
    });
    return true;
  },

  layEgg: (type, child) => {
    const { blocks, isInside, save } = areaOf(get());
    const { blocks: now } = herd.living(blocks);
    const parents = Object.keys(now).filter((key) => typeOf(now[key]!) === type);
    // Not always the same one.
    parents.sort(() => Math.random() - 0.5);
    for (const parent of parents) {
      const at = nestBeside(now, parent, isInside, child);
      if (!at) continue;
      set(save(herd.build(blocks, toKey(at), DINOSAURS[type].egg)));
      return true;
    }
    return false;
  },

  hatchEgg: (key) => {
    const { blocks, save } = areaOf(get());
    const type = blocks[key] && layerOf(typeOf(blocks[key]));
    if (type) set(save({ ...blocks, [key]: DINOSAURS[type].baby }));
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
    const { settings: before } = get();
    const settings = { ...before, ...changes };
    // Turning off unlimited blocks takes away packs that were never bought.
    set({ settings });
    set({ selectedBlock: usableBlock(get()) });
  },

  clearWorld: () => {
    const { blocks, inventory, settings } = get();
    const refund = settings.creativeMode ? 0 : valueOf(blocks);
    set({ blocks: {}, inventory: inventory + refund, lastEdit: { isRemoval: true }, lastTurnable: null });
  },

  startNewBuild: () => {
    get().settleAnimals();
    const { town } = get();
    const builds = currentBuilds(get());
    const empty = builds.find(isEmpty);
    if (empty) {
      set({
        builds,
        currentBuildId: empty.id,
        blocks: empty.blocks,
        town: arrangeTown(town, builds, empty.id),
        isTown: false,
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
        isTown: false,
        lastTurnable: null,
      });
    }
    set({ selectedBlock: usableBlock(get()) });
  },

  startGuide: (guide) => {
    const hasRoom = get().builds.length < MAX_BUILDS || currentBuilds(get()).some(isEmpty);
    if (!hasRoom) return;
    get().startNewBuild();
    const { builds, currentBuildId } = get();
    set({ builds: builds.map((build) => (build.id === currentBuildId ? { ...build, guide } : build)), mode: 'build', guideMiss: null });
    set({ selectedBlock: usableBlock(get()) });
  },

  missGuide: () => set({ guideMiss: { type: null } }),

  openBuild: (id) => {
    get().settleAnimals();
    const builds = currentBuilds(get());
    const build = builds.find((item) => item.id === id);
    if (!build) return;
    set({ builds, currentBuildId: id, blocks: build.blocks, isTown: false, lastTurnable: null, guideMiss: null });
    set({ selectedBlock: usableBlock(get()) });
  },

  deleteBuild: (id) => {
    get().settleAnimals();
    const { inventory, settings, currentBuildId, town } = get();
    const builds = currentBuilds(get());
    const removed = builds.find((build) => build.id === id);
    if (!removed) return;
    let rest = builds.filter((build) => build !== removed);
    if (rest.length === 0) rest = [{ id: 1, blocks: {} }];
    const open = rest.find((build) => build.id === currentBuildId) ?? rest[rest.length - 1]!;
    const refund = settings.creativeMode ? 0 : valueOf(removed.blocks);
    set({
      builds: rest,
      town: arrangeTown(town, rest, open.id),
      currentBuildId: open.id,
      blocks: open.blocks,
      inventory: inventory + refund,
      lastTurnable: null,
    });
    set({ selectedBlock: usableBlock(get()) });
  },

  settleAnimals: () => {
    const { blocks, save } = areaOf(get());
    const settled = herd.settled(blocks);
    if (!settled) return;
    const { homes } = settled;
    const { lastTurnable } = get();
    // They keep walking from where they are, and stay just as hungry.
    herd.rehome(homes);
    useHungerStore.getState().rehome(homes);
    set({ ...save(settled.blocks), lastTurnable: lastTurnable === null ? null : (homes.get(lastTurnable) ?? lastTurnable) });
  },

  enterTown: () => {
    get().settleAnimals();
    const builds = currentBuilds(get());
    set({ builds, town: arrangeTown(get().town, builds, get().currentBuildId), isTown: true, lastTurnable: null });
    set({ selectedBlock: usableBlock(get()) });
  },

  addPlate: (wanted) => {
    const { town } = get();
    const builds = [...currentBuilds(get())];
    const plot = wanted ?? nextFreePlot(town);
    if (plot === null || (town[plot] ?? null) !== null || !canAddPlate(builds, town)) return;
    const id = startBuild(builds, town);
    set({ builds, town: town.map((other, i) => (i === plot ? id : other)) });
  },

  swapPlots: (a, b) => {
    get().settleAnimals();
    const { town } = get();
    set({ town: town.map((id, plot) => (plot === a ? (town[b] ?? null) : plot === b ? (town[a] ?? null) : id)), lastTurnable: null });
  },
}));
