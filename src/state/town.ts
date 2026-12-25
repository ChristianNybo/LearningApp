import type { Build, BlockMap, Town } from '../types';
import { traitsOf } from '../blocks/catalog';
import { typeOf } from '../blocks/placed';
import { fromKey, GRID_SIZE, GROUND_Y, toKey } from './grid';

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

/** Gives every build with blocks, and the open one, a plot. Builds that have one already stay where they are. */
export function arrangeTown(town: Town, builds: Build[], currentBuildId: number): Town {
  const plots: Town = Array.from({ length: PLOTS }, (_, plot) => {
    const id = town[plot] ?? null;
    return builds.some((build) => build.id === id) ? id : null;
  });
  for (const { id, blocks } of builds) {
    if (plots.includes(id) || (id !== currentBuildId && Object.keys(blocks).length === 0)) continue;
    const free = FILL_ORDER.find((plot) => plots[plot] === null);
    if (free !== undefined) plots[free] = id;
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
}

export type Bounds = Pick<World, 'minX' | 'minZ' | 'maxX' | 'maxZ'>;
export const PLATE_BOUNDS: Bounds = { minX: 0, minZ: 0, maxX: GRID_SIZE, maxZ: GRID_SIZE };

/** All plots side by side. */
export function townWorld(town: Town, builds: Build[], currentBuildId: number): World {
  const home = Math.max(0, town.indexOf(currentBuildId));
  const blocks: BlockMap = {};
  const bounds = { ...PLATE_BOUNDS };
  town.forEach((id, plot) => {
    const build = builds.find((item) => item.id === id);
    if (!build) return;
    const [offsetX, offsetZ] = [
      (columnOf(plot) - columnOf(home)) * GRID_SIZE,
      (rowOf(plot) - rowOf(home)) * GRID_SIZE,
    ];
    for (const [key, block] of Object.entries(build.blocks)) {
      const { x, y, z } = fromKey(key);
      blocks[toKey({ x: x + offsetX, y, z: z + offsetZ })] = block;
    }
    bounds.minX = Math.min(bounds.minX, offsetX);
    bounds.minZ = Math.min(bounds.minZ, offsetZ);
    bounds.maxX = Math.max(bounds.maxX, offsetX + GRID_SIZE);
    bounds.maxZ = Math.max(bounds.maxZ, offsetZ + GRID_SIZE);
  });
  return { ...bounds, blocks, neighbours: [] };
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
  return { ...PLATE_BOUNDS, blocks: neighbours.length ? { ...blocks, ...strips } : blocks, neighbours };
}
