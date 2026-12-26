import { traitsOf } from '../blocks/catalog';
import { linksOf } from '../blocks/links';
import { touchBoxes, type Box } from '../blocks/models';
import { turnOf, typeOf } from '../blocks/placed';
import { occupantOf } from '../blocks/space';
import { surfaceHeight } from '../blocks/shapes';
import { fromKey, MAX_HEIGHT, toKey } from '../state/grid';
import { isInWorld, PLATE_BOUNDS, type Bounds } from '../state/town';
import type { BlockMap, BlockType, Coordinates, Turn } from '../types';

type Vec3 = Coordinates;

export interface VoxelPick {
  /** The block under the pointer, which can be a floor tile, or null on bare ground. */
  block: Coordinates | null;
  /** The empty cell where a new block would land, or null if that is outside the world. */
  place: Coordinates | null;
}

const AXES = ['x', 'y', 'z'] as const;

const SAMPLES = 12;

/** How far along the ray it meets a box between two points, or null if it misses. */
function hitBox(box: Box, base: Vec3, origin: Vec3, direction: Vec3, from = 0, to = Infinity): number | null {
  let [near, far] = [from, to];
  AXES.forEach((axis, i) => {
    const low = base[axis] + (box[i] as number) - origin[axis];
    const high = base[axis] + (box[i + 3] as number) - origin[axis];
    const d = direction[axis];
    if (d === 0) {
      if (low > 0 || high < 0) far = -Infinity;
      return;
    }
    near = Math.max(near, Math.min(low / d, high / d));
    far = Math.min(far, Math.max(low / d, high / d));
  });
  return near <= far ? near : null;
}

/** Whether the ray meets the block on its way through the cell, and not just the air around it. */
function touches(blocks: BlockMap, { key, block }: Occupant, cell: Vec3, origin: Vec3, direction: Vec3, from: number, to: number) {
  const type = typeOf(block);
  const { shape, model } = traitsOf(type);
  if (model) {
    const base = fromKey(key);
    return touchBoxes(type, turnOf(block), linksOf(blocks, type, base)).some((box) =>
      hitBox(box, base, origin, direction, from, to) !== null,
    );
  }
  if (!shape) return true;
  const inside = (n: number) => Math.min(1, Math.max(0, n));
  for (let i = 0; i <= SAMPLES; i++) {
    const t = from + ((to - from) * i) / SAMPLES;
    const [x, y, z] = AXES.map((axis) => inside(origin[axis] + direction[axis] * t - cell[axis])) as [number, number, number];
    if (y <= surfaceHeight(shape, turnOf(block), x, z)) return true;
  }
  return false;
}

type Occupant = NonNullable<ReturnType<typeof occupantOf>>;

/** Walks a ray cell by cell through the grid and returns the first block or ground cell it meets. */
export function pickVoxel(
  origin: Vec3,
  direction: Vec3,
  blocks: BlockMap,
  bounds: Bounds = PLATE_BOUNDS,
): VoxelPick | null {
  const { minX, minZ, maxX, maxZ } = bounds;
  const low: Vec3 = { x: minX, y: 0, z: minZ };
  const high: Vec3 = { x: maxX, y: MAX_HEIGHT, z: maxZ };
  // Clip the ray to the world box, remembering which face it enters through.
  let tEnter = 0;
  let tExit = Infinity;
  let entryAxis: (typeof AXES)[number] | null = null;
  for (const axis of AXES) {
    const o = origin[axis];
    const d = direction[axis];
    if (d === 0) {
      if (o < low[axis] || o >= high[axis]) return null;
      continue;
    }
    const near = ((d > 0 ? low[axis] : high[axis]) - o) / d;
    const far = ((d > 0 ? high[axis] : low[axis]) - o) / d;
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
    cell[axis] = Math.min(high[axis] - 1, Math.max(low[axis], Math.floor(at)));
    if (d === 0) continue;
    step[axis] = Math.sign(d);
    tDelta[axis] = Math.abs(1 / d);
    tNext[axis] = (cell[axis] + (d > 0 ? 1 : 0) - origin[axis]) / d;
  }

  let previous: Coordinates | null = entryAxis
    ? { ...cell, [entryAxis]: cell[entryAxis] - step[entryAxis] }
    : null;

  let entered = tEnter;
  while (AXES.every((axis) => cell[axis] >= low[axis] && cell[axis] < high[axis])) {
    const occupant = occupantOf(blocks, cell);
    const axis = tNext.x < tNext.y ? (tNext.x < tNext.z ? 'x' : 'z') : tNext.y < tNext.z ? 'y' : 'z';
    // `previous` is null only when the camera itself is inside this cell.
    // Looking through a fence at its own ground still counts as the fence, because nothing else fits there.
    const isLeavingDown = axis === 'y' && cell.y === 0 && direction.y < 0;
    if (previous && occupant && (isLeavingDown || touches(blocks, occupant, cell, origin, direction, entered, tNext[axis]))) {
      return { block: fromKey(occupant.key), place: isInWorld(bounds, previous) ? previous : null };
    }
    // The air around a slope or an animal is not a place to build, so stay with the cell before it.
    if (!occupant || !previous) previous = { ...cell };
    entered = tNext[axis];
    cell[axis] += step[axis];
    tNext[axis] += tDelta[axis];
  }

  return cell.y < 0 ? { block: blocks[toKey(cell)] ? { ...cell } : null, place: previous } : null;
}

const WHOLE_CELL: Box = [0, 0, 0, 1, 1, 1, ''];

/** Distance to what `pickVoxel` found, measured to its cell or to the ground. */
export function distanceTo({ block }: VoxelPick, origin: Vec3, direction: Vec3): number {
  const hit = block && block.y >= 0 ? hitBox(WHOLE_CELL, block, origin, direction) : null;
  return hit ?? (direction.y < 0 ? -origin.y / direction.y : Infinity);
}

/** The nearest of some figures that are between two cells, and so are not found by `pickVoxel`. */
export function pickMoving<T extends { type: BlockType; turn: Turn }>(
  origin: Vec3,
  direction: Vec3,
  figures: T[],
  positionOf: (figure: T) => Vec3,
): { figure: T; distance: number } | null {
  let nearest: { figure: T; distance: number } | null = null;
  for (const figure of figures) {
    for (const box of touchBoxes(figure.type, figure.turn, 0)) {
      const distance = hitBox(box, positionOf(figure), origin, direction);
      if (distance !== null && distance < (nearest?.distance ?? Infinity)) nearest = { figure, distance };
    }
  }
  return nearest;
}
