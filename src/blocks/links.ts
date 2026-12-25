import { GROUND_Y, toKey } from '../state/grid';
import type { BlockMap, BlockType, Coordinates } from '../types';
import { traitsOf } from './catalog';
import { typeOf } from './placed';

/** The sides of a cell. Roads and fences remember which sides they join by adding up the bits. */
export const SIDES = [
  { bit: 1, dx: 0, dz: -1 },
  { bit: 2, dx: 1, dz: 0 },
  { bit: 4, dx: 0, dz: 1 },
  { bit: 8, dx: -1, dz: 0 },
] as const;

function joinedSides(blocks: BlockMap, { x, y, z }: Coordinates, joins: (type: BlockType) => boolean) {
  let links = 0;
  for (const { bit, dx, dz } of SIDES) {
    const block = blocks[toKey({ x: x + dx, y, z: z + dz })];
    if (block !== undefined && joins(typeOf(block))) links += bit;
  }
  return links;
}

/** Roads join up by themselves, so a child never has to turn a road tile. */
export const roadLinks = (blocks: BlockMap, x: number, z: number) =>
  joinedSides(blocks, { x, y: GROUND_Y, z }, (type) => type === 'road');

/** Fences join each other, and whole blocks such as the wall of a house. */
export const fenceLinks = (blocks: BlockMap, at: Coordinates) =>
  joinedSides(blocks, at, (type) => {
    const { model, shape, isPlant, isTile, isPassable } = traitsOf(type);
    return model === 'fence' || !(model || shape || isPlant || isTile || isPassable);
  });

/** The joined sides of any block. Always 0 for blocks that do not join up. */
export function linksOf(blocks: BlockMap, type: BlockType, at: Coordinates): number {
  if (type === 'road') return roadLinks(blocks, at.x, at.z);
  return traitsOf(type).model === 'fence' ? fenceLinks(blocks, at) : 0;
}
