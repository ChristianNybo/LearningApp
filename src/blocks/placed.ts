import type { BlockType, PlacedBlock, Turn } from '../types';

/**
 * A placed block is saved as its type, plus ":1" to ":3" when it has been turned.
 * Blocks that look the same from every side are always just their type.
 */
export const placed = (type: BlockType, turn: Turn = 0): PlacedBlock => (turn === 0 ? type : `${type}:${turn}`);

export const typeOf = (block: PlacedBlock) => block.split(':', 1)[0] as BlockType;

export const turnOf = (block: PlacedBlock) => Number(block.split(':')[1] ?? 0) as Turn;

/** The quarter turn that points closest to a direction seen from above. */
export const turnTowards = (x: number, z: number) => ((Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) + 4) % 4) as Turn;
