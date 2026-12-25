import { traitsOf } from '../blocks/catalog';
import { turnOf, typeOf } from '../blocks/placed';
import { surfaceHeight } from '../blocks/shapes';
import { GRID_SIZE, MAX_HEIGHT, isInBounds, toKey } from '../state/grid';
import type { BlockMap, Coordinates, PlacedBlock } from '../types';

type Vec3 = Coordinates;

export interface VoxelPick {
  /** The block under the pointer, which can be a floor tile, or null on bare ground. */
  block: Coordinates | null;
  /** The empty cell where a new block would land, or null if that is outside the world. */
  place: Coordinates | null;
}

const AXES = ['x', 'y', 'z'] as const;
const LIMIT: Vec3 = { x: GRID_SIZE, y: MAX_HEIGHT, z: GRID_SIZE };

const SAMPLES = 12;

/** Whether the ray meets stairs or a slope on its way through the cell, and not just the air above it. */
function touchesShape(block: PlacedBlock, cell: Vec3, origin: Vec3, direction: Vec3, from: number, to: number) {
  const { shape } = traitsOf(typeOf(block));
  if (!shape) return true;
  const inside = (n: number) => Math.min(1, Math.max(0, n));
  for (let i = 0; i <= SAMPLES; i++) {
    const t = from + ((to - from) * i) / SAMPLES;
    const [x, y, z] = AXES.map((axis) => inside(origin[axis] + direction[axis] * t - cell[axis])) as [number, number, number];
    if (y <= surfaceHeight(shape, turnOf(block), x, z)) return true;
  }
  return false;
}

/** Walks a ray cell by cell through the grid and returns the first block or ground cell it meets. */
export function pickVoxel(origin: Vec3, direction: Vec3, blocks: BlockMap): VoxelPick | null {
  // Clip the ray to the world box, remembering which face it enters through.
  let tEnter = 0;
  let tExit = Infinity;
  let entryAxis: (typeof AXES)[number] | null = null;
  for (const axis of AXES) {
    const o = origin[axis];
    const d = direction[axis];
    if (d === 0) {
      if (o < 0 || o >= LIMIT[axis]) return null;
      continue;
    }
    const near = ((d > 0 ? 0 : LIMIT[axis]) - o) / d;
    const far = ((d > 0 ? LIMIT[axis] : 0) - o) / d;
    if (near > tEnter) {
      tEnter = near;
      entryAxis = axis;
    }
    tExit = Math.min(tExit, far);
  }
  if (tEnter >= tExit) return null;

  const cell: Vec3 = { x: 0, y: 0, z: 0 };
  const step: Vec3 = { x: 0, y: 0, z: 0 };
  const tNext: Vec3 = { x: Infinity, y: Infinity, z: Infinity };
  const tDelta: Vec3 = { x: Infinity, y: Infinity, z: Infinity };
  for (const axis of AXES) {
    const d = direction[axis];
    const at = origin[axis] + d * tEnter;
    cell[axis] = Math.min(LIMIT[axis] - 1, Math.max(0, Math.floor(at)));
    if (d === 0) continue;
    step[axis] = Math.sign(d);
    tDelta[axis] = Math.abs(1 / d);
    tNext[axis] = (cell[axis] + (d > 0 ? 1 : 0) - origin[axis]) / d;
  }

  let previous: Coordinates | null = entryAxis
    ? { ...cell, [entryAxis]: cell[entryAxis] - step[entryAxis] }
    : null;

  let entered = tEnter;
  while (isInBounds(cell)) {
    const block = blocks[toKey(cell)];
    const axis = tNext.x < tNext.y ? (tNext.x < tNext.z ? 'x' : 'z') : tNext.y < tNext.z ? 'y' : 'z';
    // `previous` is null only when the camera itself is inside this cell.
    if (previous && block && touchesShape(block, cell, origin, direction, entered, tNext[axis])) {
      return { block: { ...cell }, place: isInBounds(previous) ? previous : null };
    }
    // The air above a slope is not a place to build, so stay with the cell before it.
    if (!block || !previous) previous = { ...cell };
    entered = tNext[axis];
    cell[axis] += step[axis];
    tNext[axis] += tDelta[axis];
  }

  return cell.y < 0 ? { block: blocks[toKey(cell)] ? { ...cell } : null, place: previous } : null;
}
