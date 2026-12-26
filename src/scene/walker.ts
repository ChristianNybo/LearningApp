import { traitsOf } from '../blocks/catalog';
import { turnOf, typeOf } from '../blocks/placed';
import { occupantOf } from '../blocks/space';
import { walkHeight } from '../blocks/shapes';
import { MAX_HEIGHT, toKey } from '../state/grid';
import { PLATE_BOUNDS, type Bounds } from '../state/town';
import type { BlockMap, BlockType } from '../types';

/** Where the child stands in walking mode. `floor` is the height of the ground under their feet. */
export interface Walker {
  x: number;
  z: number;
  floor: number;
}

const BODY_RADIUS = 0.25;
/** How far off the middle of an opening the child can be and still be guided in. */
const GUIDE_REACH = 0.6;
/** Looks a little further than the body, so the head is already down when it reaches a low opening. */
const HEAD_RADIUS = 0.55;
const EYE_HEIGHT = 1.5;
/** Free height above the eyes. */
const HEADROOM = 0.2;
/** Free height needed to get through, just under one block. */
const BODY_HEIGHT = 0.95;
const MODEL_HEIGHT = 1.5;
const EPSILON = 0.001;
/** How far outside the grid the child can walk, to see the build from the outside. */
const OUTSIDE = 4;

/**
 * Height of the top of a block where the child stands, or null if it is not in the way. Doors, flowers,
 * water and fences can be walked through. Fences are only there to keep the animals in.
 */
function topOf(blocks: BlockMap, [cx, cz]: Column, y: number, x: number, z: number): number | null {
  const block = occupantOf(blocks, { x: cx, y, z: cz })?.block;
  if (block === undefined) return null;
  const { isPassable, shape, model } = traitsOf(typeOf(block));
  if (isPassable || model === 'fence') return null;
  // Too high to step onto, so that animals are not climbed.
  if (model) return y + MODEL_HEIGHT;
  if (!shape) return y + 1;
  // Next to the block, its nearest edge counts.
  const inside = (n: number) => Math.min(1, Math.max(0, n));
  return y + walkHeight(shape, turnOf(block), inside(x - cx), inside(z - cz));
}

type Column = [x: number, z: number];

function columnsAround(x: number, z: number, radius: number): Column[] {
  const columns: Column[] = [];
  for (let cx = Math.floor(x - radius); cx <= Math.floor(x + radius); cx++) {
    for (let cz = Math.floor(z - radius); cz <= Math.floor(z + radius); cz++) columns.push([cx, cz]);
  }
  return columns;
}

/**
 * Finds the height to stand at, coming from `level`. Climbs at most `maxClimb` blocks and
 * falls any distance. Returns null when the way is blocked.
 */
export function findFloor(blocks: BlockMap, x: number, z: number, level: number, maxClimb: number): number | null {
  const obstacles: { bottom: number; top: number }[] = [];
  for (const column of columnsAround(x, z, BODY_RADIUS)) {
    for (let y = 0; y < MAX_HEIGHT; y++) {
      const top = topOf(blocks, column, y, x, z);
      if (top !== null) obstacles.push({ bottom: y, top });
    }
  }
  let floor = level;
  for (;;) {
    const blocking = obstacles.filter(({ bottom, top }) => top > floor + EPSILON && bottom < floor + BODY_HEIGHT);
    if (blocking.length === 0) break;
    floor = Math.max(...blocking.map(({ top }) => top));
    if (floor > level + maxClimb + EPSILON) return null;
  }
  if (floor > level) return floor;
  return Math.max(0, ...obstacles.filter(({ top }) => top <= level + EPSILON).map(({ top }) => top));
}

/** Settles the walker after blocks were added or removed around their feet. */
export function settle(blocks: BlockMap, walker: Walker): Walker {
  const floor = findFloor(blocks, walker.x, walker.z, walker.floor, MAX_HEIGHT) ?? walker.floor;
  return floor === walker.floor ? walker : { ...walker, floor };
}

const clampToWorld = (n: number, min: number, max: number) => Math.min(max + OUTSIDE, Math.max(min - OUTSIDE, n));

/**
 * When something blocks the way, looks for an opening just to the side and shifts the walker
 * towards it. Without this, small children get stuck on door frames.
 */
function guideToOpening(blocks: BlockMap, walker: Walker, axis: 'x' | 'z', goal: number): Walker {
  const other = axis === 'x' ? 'z' : 'x';
  const distance = Math.abs(goal - walker[axis]);
  const isOpen = (place: { x: number; z: number }) =>
    findFloor(blocks, place.x, place.z, walker.floor, 0) !== null;
  for (let shift = 0.05; shift <= GUIDE_REACH; shift += 0.05) {
    for (const sign of [1, -1]) {
      const beside = { x: walker.x, z: walker.z, [other]: walker[other] + sign * shift };
      if (!isOpen(beside) || !isOpen({ ...beside, [axis]: goal })) continue;
      const nudged = { ...walker, [other]: walker[other] + sign * Math.min(shift, distance) };
      return isOpen(nudged) ? nudged : walker;
    }
  }
  return walker;
}

/** Walks relative to the way the child faces. Slides along walls and steps up single blocks. */
export function moveWalker(
  blocks: BlockMap,
  walker: Walker,
  /** Facing direction in radians. 0 looks towards -z, and turning left increases it. */
  yaw: number,
  right: number,
  ahead: number,
  { minX, minZ, maxX, maxZ }: Bounds = PLATE_BOUNDS,
): Walker {
  const x = clampToWorld(walker.x - Math.sin(yaw) * ahead + Math.cos(yaw) * right, minX, maxX);
  const z = clampToWorld(walker.z - Math.cos(yaw) * ahead - Math.sin(yaw) * right, minZ, maxZ);
  let moved = walker;
  const isMostlyX = Math.abs(x - walker.x) > Math.abs(z - walker.z);
  const alongX = findFloor(blocks, x, moved.z, moved.floor, 1);
  if (alongX !== null) moved = { x, z: moved.z, floor: alongX };
  else if (isMostlyX) moved = guideToOpening(blocks, moved, 'x', x);
  const alongZ = findFloor(blocks, moved.x, z, moved.floor, 1);
  if (alongZ !== null) moved = { x: moved.x, z, floor: alongZ };
  else if (!isMostlyX) moved = guideToOpening(blocks, moved, 'z', z);
  return moved;
}

/** Nothing to duck under, such as a fence on top of another. */
function isLight(type: BlockType) {
  const { isPlant, model } = traitsOf(type);
  return isPlant === true || model === 'fence';
}

/** Eye height above the floor. Ducks under anything low, such as the block above a door. */
export function eyeHeight(blocks: BlockMap, { x, z, floor }: Walker): number {
  let room = EYE_HEIGHT + HEADROOM;
  for (const column of columnsAround(x, z, HEAD_RADIUS)) {
    const feet = Math.floor(floor + EPSILON);
    const isWall = [feet, feet + 1].some((y) => {
      const top = topOf(blocks, column, y, x, z);
      return top !== null && top > floor + EPSILON && y < floor + BODY_HEIGHT;
    });
    if (isWall) continue;
    for (let y = feet + 1; y < floor + room; y++) {
      const above = blocks[toKey({ x: column[0], y, z: column[1] })];
      if (above !== undefined && y >= floor + BODY_HEIGHT && !isLight(typeOf(above))) room = y - floor;
    }
  }
  return room - HEADROOM;
}
