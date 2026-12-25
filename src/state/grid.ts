import type { Coordinates } from '../types';

export const GRID_SIZE = 16;
export const MAX_HEIGHT = 12;
/** Floor tiles are kept one step below the lowest blocks. */
export const GROUND_Y = -1;

export const toKey = ({ x, y, z }: Coordinates) => `${x},${y},${z}`;

export function fromKey(key: string): Coordinates {
  const [x = 0, y = 0, z = 0] = key.split(',').map(Number);
  return { x, y, z };
}

export const isInBounds = ({ x, y, z }: Coordinates) =>
  x >= 0 && x < GRID_SIZE && z >= 0 && z < GRID_SIZE && y >= 0 && y < MAX_HEIGHT;

export const isGroundCell = ({ x, y, z }: Coordinates) => y === GROUND_Y && isInBounds({ x, y: 0, z });
