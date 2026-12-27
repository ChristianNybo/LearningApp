import type { Build, BlockMap, Coordinates, Town } from '../types';
import { traitsOf } from '../blocks/catalog';
import { ghostsOf } from '../blocks/guides';
import { typeOf } from '../blocks/placed';
import { fromKey, GRID_SIZE, GROUND_Y, isInBounds, MAX_HEIGHT, toKey } from './grid';

/** The town is a map of plots, read row by row. Rows go from far away (-z) towards the child. */
export const TOWN_COLUMNS = 4;
export const TOWN_ROWS = 8;
const PLOTS = TOWN_COLUMNS * TOWN_ROWS;

export const columnOf = (plot: number) => plot % TOWN_COLUMNS;
export const rowOf = (plot: number) => Math.floor(plot / TOWN_COLUMNS);

/** Plots in the order they are filled, which keeps a small town roughly square. */
const FILL_ORDER = Array.from({ length: PLOTS }, (_, plot) => plot).sort(
  (a, b) => Math.max(columnOf(a), rowOf(a)) - Math.max(columnOf(b), rowOf(b)) || a - b,
);

/** The free plot that is filled next, or null when the town is full. */
export const nextFreePlot = (town: Town) => FILL_ORDER.find((plot) => (town[plot] ?? null) === null) ?? null;

/** Gives every build with blocks, and the open one, a plot. Builds that have one already stay where they are. */
export function arrangeTown(town: Town, builds: Build[], currentBuildId: number): Town {
  const plots: Town = Array.from({ length: PLOTS }, (_, plot) => {
    const id = town[plot] ?? null;
    return builds.some((build) => build.id === id) ? id : null;
  });
  for (const { id, blocks, guide } of builds) {
    if (plots.includes(id) || (id !== currentBuildId && !guide && Object.keys(blocks).length === 0)) continue;
    const free = nextFreePlot(plots);
    if (free !== null) plots[free] = id;
  }
  return plots;
}

/** What the scene shows: one plate, or the whole town. The open plate always starts at (0, 0). */
export interface World {
  /** Everything to draw and walk on. */
  blocks: BlockMap;
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  /** Neighbouring plots around a single plate, as steps in x and z. */
  neighbours: { dx: number; dz: number }[];
  /** The missing blocks of models that are being built. */
  ghosts: BlockMap;
  /** The build with an unfinished model that a cell belongs to. In the town, those plates are left alone. */
  modelAt: (cell: Coordinates) => number | null;
  /** Whether a cell belongs to a plate that is shown, and not to a gap between them. */
  isOnPlate: (cell: Coordinates) => boolean;
}

export type Bounds = Pick<World, 'minX' | 'minZ' | 'maxX' | 'maxZ'>;
export const PLATE_BOUNDS: Bounds = { minX: 0, minZ: 0, maxX: GRID_SIZE, maxZ: GRID_SIZE };

/** The plot that a cell of the town world is in, or null outside the map. */
function plotAt(town: Town, currentBuildId: number, { x, z }: Coordinates): number | null {
  const home = Math.max(0, town.indexOf(currentBuildId));
  const [column, row] = [columnOf(home) + Math.floor(x / GRID_SIZE), rowOf(home) + Math.floor(z / GRID_SIZE)];
  return column < 0 || column >= TOWN_COLUMNS || row < 0 || row >= TOWN_ROWS ? null : row * TOWN_COLUMNS + column;
}

export const isInWorld = ({ minX, minZ, maxX, maxZ }: Bounds, { x, y, z }: Coordinates) =>
  x >= minX && x < maxX && z >= minZ && z < maxZ && y >= 0 && y < MAX_HEIGHT;

/** Whether a cell belongs to a build that has a plot. The gaps between them do not. */
export const isOnPlate = (town: Town, currentBuildId: number, cell: Coordinates) => {
  const plot = plotAt(town, currentBuildId, cell);
  return plot !== null && (town[plot] ?? null) !== null;
};

/**
 * Saves what has changed in the town world in the builds it belongs to. Building on an empty plot
 * starts a build there: `startBuild` adds one to the list and returns its id.
 */
export function saveTown(
  before: BlockMap,
  after: BlockMap,
  { town, builds, currentBuildId }: { town: Town; builds: Build[]; currentBuildId: number },
  startBuild: (builds: Build[], town: Town) => number,
): { town: Town; builds: Build[] } {
  const next = { town: [...town], builds: [...builds] };
  const copied = new Set<number>();
  const keys = new Set([...Object.keys(before), ...Object.keys(after)].filter((key) => before[key] !== after[key]));
  for (const key of keys) {
    const { x, y, z } = fromKey(key);
    const plot = plotAt(town, currentBuildId, { x, y, z });
    if (plot === null) continue;
    const id = next.town[plot] ?? startBuild(next.builds, next.town);
    next.town[plot] = id;
    const index = next.builds.findIndex((build) => build.id === id);
    if (!copied.has(id)) next.builds[index] = { ...next.builds[index]!, blocks: { ...next.builds[index]!.blocks } };
    copied.add(id);
    const { blocks } = next.builds[index]!;
    const local = toKey({ x: x - Math.floor(x / GRID_SIZE) * GRID_SIZE, y, z: z - Math.floor(z / GRID_SIZE) * GRID_SIZE });
    const block = after[key];
    if (block === undefined) delete blocks[local];
    else blocks[local] = block;
  }
  return next;
}

/** All plots side by side. */
export function townWorld(town: Town, builds: Build[], currentBuildId: number): World {
  const home = Math.max(0, town.indexOf(currentBuildId));
  const blocks: BlockMap = {};
  const ghosts: BlockMap = {};
  const bounds = { ...PLATE_BOUNDS };
  town.forEach((id, plot) => {
    const build = builds.find((item) => item.id === id);
    if (!build) return;
    const [offsetX, offsetZ] = [
      (columnOf(plot) - columnOf(home)) * GRID_SIZE,
      (rowOf(plot) - rowOf(home)) * GRID_SIZE,
    ];
    const show = (from: BlockMap, to: BlockMap) => {
      for (const [key, block] of Object.entries(from)) {
        const { x, y, z } = fromKey(key);
        to[toKey({ x: x + offsetX, y, z: z + offsetZ })] = block;
      }
    };
    show(build.blocks, blocks);
    show(ghostsOf(build.guide, build.blocks), ghosts);
    bounds.minX = Math.min(bounds.minX, offsetX);
    bounds.minZ = Math.min(bounds.minZ, offsetZ);
    bounds.maxX = Math.max(bounds.maxX, offsetX + GRID_SIZE);
    bounds.maxZ = Math.max(bounds.maxZ, offsetZ + GRID_SIZE);
  });
  const modelAt = (cell: Coordinates) => {
    const plot = plotAt(town, currentBuildId, cell);
    const build = plot === null ? undefined : builds.find(({ id }) => id === town[plot]);
    return build?.guide ? build.id : null;
  };
  return { ...bounds, blocks, ghosts, neighbours: [], modelAt, isOnPlate: (cell) => isOnPlate(town, currentBuildId, cell) };
}

const SIDES = [
  { dx: 0, dz: -1 },
  { dx: 1, dz: 0 },
  { dx: 0, dz: 1 },
  { dx: -1, dz: 0 },
];

/**
 * One plate, with a flat strip outside each side that has a neighbour. The strip shows what
 * stands along the neighbour's edge, so that roads and walls can be lined up with it.
 */
export function plateWorld(blocks: BlockMap, town: Town, builds: Build[], currentBuildId: number): World {
  const home = town.indexOf(currentBuildId);
  const strips: BlockMap = {};
  const neighbours: World['neighbours'] = [];
  for (const { dx, dz } of home < 0 ? [] : SIDES) {
    const [column, row] = [columnOf(home) + dx, rowOf(home) + dz];
    if (column < 0 || column >= TOWN_COLUMNS || row < 0 || row >= TOWN_ROWS) continue;
    const id = town[row * TOWN_COLUMNS + column];
    const neighbour = builds.find((build) => build.id === id);
    if (!neighbour) continue;
    neighbours.push({ dx, dz });
    for (let along = 0; along < GRID_SIZE; along++) {
      // Their nearest row: the first cells when they are to the right or in front, otherwise the last.
      const edge = dx + dz > 0 ? 0 : GRID_SIZE - 1;
      const [x, z] = dx === 0 ? [along, edge] : [edge, along];
      const standing = neighbour.blocks[toKey({ x, y: 0, z })];
      const { model, isPlant, isSeeThrough } = standing ? traitsOf(typeOf(standing)) : {};
      // Fences are shown as they are, so that they join up across the edge.
      if (standing && model === 'fence') strips[toKey({ x: x + dx * GRID_SIZE, y: 0, z: z + dz * GRID_SIZE })] = standing;
      const isShown = standing && !model && !isPlant && !isSeeThrough;
      const block = isShown ? standing : neighbour.blocks[toKey({ x, y: GROUND_Y, z })];
      if (block) strips[toKey({ x: x + dx * GRID_SIZE, y: GROUND_Y, z: z + dz * GRID_SIZE })] = typeOf(block);
    }
  }
  const ghosts = ghostsOf(builds.find(({ id }) => id === currentBuildId)?.guide, blocks);
  return { ...PLATE_BOUNDS, ghosts, modelAt: () => null, blocks: neighbours.length ? { ...blocks, ...strips } : blocks, neighbours, isOnPlate: isInBounds };
}
