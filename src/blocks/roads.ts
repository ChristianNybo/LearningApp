import { GROUND_Y, toKey } from '../state/grid';
import type { BlockMap } from '../types';

/** Which sides of a road tile meet another road, added together. */
export const ROAD_SIDES = [
  { bit: 1, dx: 0, dz: -1 },
  { bit: 2, dx: 1, dz: 0 },
  { bit: 4, dx: 0, dz: 1 },
  { bit: 8, dx: -1, dz: 0 },
] as const;

/** Roads join up by themselves, so a child never has to turn a road tile. */
export const roadLinks = (blocks: BlockMap, x: number, z: number) =>
  ROAD_SIDES.reduce(
    (sum, { bit, dx, dz }) => sum + (blocks[toKey({ x: x + dx, y: GROUND_Y, z: z + dz })] === 'road' ? bit : 0),
    0,
  );
