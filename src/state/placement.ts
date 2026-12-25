import { traitsOf } from '../blocks/catalog';
import { placed, turnOf, typeOf } from '../blocks/placed';
import { cellsOf, occupantOf } from '../blocks/space';
import type { BlockMap, BlockType, Coordinates, Turn } from '../types';
import { fromKey, isInBounds, toKey } from './grid';

const isAnimalAt = (blocks: BlockMap, cell: Coordinates) => {
  const occupant = occupantOf(blocks, cell);
  return occupant !== null && traitsOf(typeOf(occupant.block)).isAnimal === true;
};

const hasRoom = (blocks: BlockMap, type: BlockType, turn: Turn, at: Coordinates) =>
  cellsOf(type, turn, at).every((cell) => isInBounds(cell) && occupantOf(blocks, cell) === null);

/** Where a block ends up. Animals drop to the nearest surface. Returns null if there is no room for it. */
function landing(blocks: BlockMap, type: BlockType, turn: Turn, at: Coordinates): Coordinates | null {
  if (!hasRoom(blocks, type, turn, at)) return null;
  if (!traitsOf(type).isAnimal) return at;
  let spot = at;
  while (hasRoom(blocks, type, turn, { ...spot, y: spot.y - 1 })) spot = { ...spot, y: spot.y - 1 };
  // Animals never stand on each other, whichever of them came first.
  const touchesAnimal = cellsOf(type, turn, spot).some(
    (cell) => isAnimalAt(blocks, { ...cell, y: cell.y - 1 }) || isAnimalAt(blocks, { ...cell, y: cell.y + 1 }),
  );
  return touchesAnimal ? null : spot;
}

/** Finds a place for a block. A large animal near a wall or the edge looks another way if that gives it room. */
export function findSpot(blocks: BlockMap, type: BlockType, wanted: Turn, at: Coordinates) {
  for (const more of [0, 1, 3, 2]) {
    const turn = ((wanted + more) % 4) as Turn;
    const spot = landing(blocks, type, turn, at);
    if (spot) return { at: spot, turn };
  }
  return null;
}

/** Puts a block that is already placed back in another direction, or lets it drop. Null if that changes nothing. */
function putBack(blocks: BlockMap, key: string, turns: Turn[]): { blocks: BlockMap; key: string } | null {
  const { [key]: block, ...others } = blocks;
  if (!block) return null;
  for (const turn of turns) {
    const spot = landing(others, typeOf(block), turn, fromKey(key));
    if (!spot) continue;
    const next = toKey(spot);
    if (next === key && turn === turnOf(block)) return null;
    return { blocks: { ...others, [next]: placed(typeOf(block), turn) }, key: next };
  }
  return null;
}

/** Turns a block to the next direction it has room for. */
export function turned(blocks: BlockMap, key: string) {
  const turn = turnOf(blocks[key]!);
  return putBack(blocks, key, [1, 2, 3].map((more) => ((turn + more) % 4) as Turn));
}

/** Lets the animal just above a cell drop, once the cell is empty. */
export function dropOnto(blocks: BlockMap, cell: Coordinates) {
  const above = occupantOf(blocks, { ...cell, y: cell.y + 1 });
  if (!above || !traitsOf(typeOf(above.block)).isAnimal) return null;
  const dropped = putBack(blocks, above.key, [turnOf(above.block)]);
  return dropped && { ...dropped, from: above.key };
}
