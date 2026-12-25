import { fromKey, toKey } from '../state/grid';
import type { BlockMap, BlockType, Coordinates, PlacedBlock, Turn } from '../types';
import { traitsOf } from './catalog';
import { turnOf, typeOf } from './placed';

/** Every cell a block fills. Large animals reach back and to the right of the cell they are placed in. */
export function cellsOf(type: BlockType, turn: Turn, at: Coordinates): Coordinates[] {
  const [width, height, length] = traitsOf(type).size ?? [1, 1, 1];
  const cells: Coordinates[] = [];
  for (let right = 0; right < width; right++) {
    for (let back = 0; back < length; back++) {
      let [dx, dz] = [right, -back];
      for (let i = 0; i < turn; i++) [dx, dz] = [dz, -dx];
      for (let dy = 0; dy < height; dy++) cells.push({ x: at.x + dx, y: at.y + dy, z: at.z + dz });
    }
  }
  return cells;
}

/** The extra cells of large animals, each with the cell its animal is saved in. */
const reaches = new WeakMap<BlockMap, Map<string, string>>();
function reachOf(blocks: BlockMap) {
  let reach = reaches.get(blocks);
  if (!reach) {
    reach = new Map();
    for (const [key, block] of Object.entries(blocks)) {
      if (!traitsOf(typeOf(block)).size) continue;
      for (const cell of cellsOf(typeOf(block), turnOf(block), fromKey(key))) reach.set(toKey(cell), key);
    }
    reaches.set(blocks, reach);
  }
  return reach;
}

/** What fills a cell, and the cell it is saved in. These differ for the back of a large animal. */
export function occupantOf(blocks: BlockMap, cell: Coordinates): { key: string; block: PlacedBlock } | null {
  const own = toKey(cell);
  const key = blocks[own] ? own : reachOf(blocks).get(own);
  const block = key === undefined ? undefined : blocks[key];
  return block === undefined ? null : { key: key!, block };
}
