import { traitsOf } from '../blocks/catalog';
import { GRID_SIZE, MAX_HEIGHT, toKey } from '../state/grid';
import type { BlockMap } from '../types';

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
const DUCKED_EYE_HEIGHT = 0.8;
/** How far outside the grid the child can walk, to see the build from the outside. */
const OUTSIDE = 4;

/** Doors, flowers and water can be walked through, so even a house with a single door block can be entered. */
function isSolid(blocks: BlockMap, x: number, y: number, z: number) {
  const type = blocks[toKey({ x, y, z })];
  return type !== undefined && !traitsOf(type).isPassable;
}

function columnsAround(x: number, z: number, radius: number): [number, number][] {
  const columns: [number, number][] = [];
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
  const columns = columnsAround(x, z, BODY_RADIUS);
  const isFree = (y: number) => columns.every(([cx, cz]) => !isSolid(blocks, cx, y, cz));
  let floor = level;
  while (!isFree(floor)) {
    floor++;
    if (floor > level + maxClimb) return null;
  }
  if (floor === level) while (floor > 0 && isFree(floor - 1)) floor--;
  return floor;
}

/** Settles the walker after blocks were added or removed around their feet. */
export function settle(blocks: BlockMap, walker: Walker): Walker {
  const floor = findFloor(blocks, walker.x, walker.z, walker.floor, MAX_HEIGHT) ?? walker.floor;
  return floor === walker.floor ? walker : { ...walker, floor };
}

const clampToWorld = (n: number) => Math.min(GRID_SIZE + OUTSIDE, Math.max(-OUTSIDE, n));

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
): Walker {
  const x = clampToWorld(walker.x - Math.sin(yaw) * ahead + Math.cos(yaw) * right);
  const z = clampToWorld(walker.z - Math.cos(yaw) * ahead - Math.sin(yaw) * right);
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

/** Eye height above the floor. Ducks under anything lower than two blocks, such as above a door. */
export function eyeHeight(blocks: BlockMap, { x, z, floor }: Walker): number {
  const isLow = columnsAround(x, z, HEAD_RADIUS).some(
    ([cx, cz]) => {
      const above = blocks[toKey({ x: cx, y: floor + 1, z: cz })];
      return !isSolid(blocks, cx, floor, cz) && above !== undefined && !traitsOf(above).isPlant;
    },
  );
  return isLow ? DUCKED_EYE_HEIGHT : EYE_HEIGHT;
}
