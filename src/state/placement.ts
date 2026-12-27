import { traitsOf } from '../blocks/catalog';
import { layerOf } from '../blocks/dinosaurs';
import { placed, turnOf, typeOf } from '../blocks/placed';
import { isCorner, walkHeight, type Shape } from '../blocks/shapes';
import { cellsOf, occupantOf } from '../blocks/space';
import type { BlockMap, BlockType, Coordinates, Turn } from '../types';
import { fromKey, isInBounds, isSamePlate, toKey } from './grid';
import { FORWARD, isFloor } from './herd';

/** Animals and eggs never hang in the air. */
const canFall = (type: BlockType) => traitsOf(type).isAnimal === true || layerOf(type) !== null;

const isAnimalAt = (blocks: BlockMap, cell: Coordinates) => {
  const occupant = occupantOf(blocks, cell);
  return occupant !== null && traitsOf(typeOf(occupant.block)).isAnimal === true;
};

/** Tells whether a cell can be built in. One plate unless something else is asked for. */
export type IsInside = (cell: Coordinates) => boolean;

/** Large animals stay on one plate, because they are saved with it. */
const hasRoom = (blocks: BlockMap, type: BlockType, turn: Turn, at: Coordinates, isInside: IsInside) =>
  cellsOf(type, turn, at).every((cell) => isInside(cell) && isSamePlate(cell, at) && occupantOf(blocks, cell) === null);

/** Where a block ends up. Animals drop to the nearest surface. Returns null if there is no room for it. */
function landing(blocks: BlockMap, type: BlockType, turn: Turn, at: Coordinates, isInside: IsInside): Coordinates | null {
  if (!hasRoom(blocks, type, turn, at, isInside)) return null;
  if (!canFall(type)) return at;
  let spot = at;
  while (hasRoom(blocks, type, turn, { ...spot, y: spot.y - 1 }, isInside)) spot = { ...spot, y: spot.y - 1 };
  // Animals never stand on each other, whichever of them came first.
  const touchesAnimal = cellsOf(type, turn, spot).some(
    (cell) => isAnimalAt(blocks, { ...cell, y: cell.y - 1 }) || isAnimalAt(blocks, { ...cell, y: cell.y + 1 }),
  );
  return touchesAnimal ? null : spot;
}

/** Finds a place for a block. A large animal near a wall or the edge looks another way if that gives it room. */
export function findSpot(blocks: BlockMap, type: BlockType, wanted: Turn, at: Coordinates, isInside: IsInside = isInBounds) {
  for (const more of [0, 1, 3, 2]) {
    const turn = ((wanted + more) % 4) as Turn;
    const spot = landing(blocks, type, turn, at, isInside);
    if (spot) return { at: spot, turn };
  }
  return null;
}

const isNextTo = (a: Coordinates, b: Coordinates) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z)) === 1;

/** The four neighbours, with two places on the edge they share, seen from this cell. */
const EDGES = [
  { x: 0, z: -1, places: [[0, 0], [1, 0]] },
  { x: -1, z: 0, places: [[0, 0], [0, 1]] },
  { x: 0, z: 1, places: [[0, 1], [1, 1]] },
  { x: 1, z: 0, places: [[1, 0], [1, 1]] },
] as const;

/**
 * The direction for a new piece of stairs or roof. Beside a corner, and for corners themselves, it is
 * the one where most edges meet at the same height. Otherwise it follows the piece placed last, if that
 * is beside it, or rises the way the child looks.
 */
export function turnToFit(blocks: BlockMap, shape: Shape, at: Coordinates, lastKey: string | null, facing: Turn): Turn {
  const shapeOf = (key: string) => {
    const block = blocks[key];
    const other = block && traitsOf(typeOf(block)).shape;
    return other ? { shape: other, turn: turnOf(block) } : null;
  };
  const last = lastKey !== null && isNextTo(at, fromKey(lastKey)) ? shapeOf(lastKey) : null;
  const wanted = last && isCorner(last.shape) === isCorner(shape) ? last.turn : facing;

  const neighbours = EDGES.flatMap(({ x, z, places }) => {
    const other = shapeOf(toKey({ x: at.x + x, y: at.y, z: at.z + z }));
    return other ? [{ ...other, x, z, places }] : [];
  });
  if (!isCorner(shape) && !neighbours.some((other) => isCorner(other.shape))) return wanted;

  const fitOf = (turn: Turn) =>
    neighbours.filter((other) =>
      other.places.every(
        ([x, z]) => walkHeight(shape, turn, x, z) === walkHeight(other.shape, other.turn, x - other.x, z - other.z),
      ),
    ).length;
  return [1, 2, 3].map((more) => ((wanted + more) % 4) as Turn).reduce((best, turn) => (fitOf(turn) > fitOf(best) ? turn : best), wanted);
}

/** Puts a block that is already placed back in another direction, or lets it drop. Null if that changes nothing. */
function putBack(blocks: BlockMap, key: string, turns: Turn[], isInside: IsInside): { blocks: BlockMap; key: string } | null {
  const { [key]: block, ...others } = blocks;
  if (!block) return null;
  for (const turn of turns) {
    const spot = landing(others, typeOf(block), turn, fromKey(key), isInside);
    if (!spot) continue;
    const next = toKey(spot);
    if (next === key && turn === turnOf(block)) return null;
    return { blocks: { ...others, [next]: placed(typeOf(block), turn) }, key: next };
  }
  return null;
}

/** Turns a block to the next direction it has room for. */
export function turned(blocks: BlockMap, key: string, isInside: IsInside = isInBounds) {
  const turn = turnOf(blocks[key]!);
  return putBack(blocks, key, [1, 2, 3].map((more) => ((turn + more) % 4) as Turn), isInside);
}

/** Lets the animal or egg just above a cell drop, once the cell is empty. */
export function dropOnto(blocks: BlockMap, cell: Coordinates, isInside: IsInside = isInBounds) {
  const above = occupantOf(blocks, { ...cell, y: cell.y + 1 });
  if (!above || !canFall(typeOf(above.block))) return null;
  const dropped = putBack(blocks, above.key, [turnOf(above.block)], isInside);
  return dropped && { ...dropped, from: above.key };
}

/** A free cell on the ground beside an animal, on the same plate, and behind it if possible. Never where the child stands. */
export function nestBeside(blocks: BlockMap, key: string, isInside: IsInside, child: Coordinates | null): Coordinates | null {
  const block = blocks[key]!;
  const [turn, at] = [turnOf(block), fromKey(key)];
  const [ahead, side] = FORWARD[turn];
  const inFront = ({ x, z }: Coordinates) => (x - at.x) * ahead + (z - at.z) * side;
  return (
    cellsOf(typeOf(block), turn, at)
      .filter(({ y }) => y === at.y)
      .flatMap((cell) => EDGES.map(({ x, z }) => ({ x: cell.x + x, y: cell.y, z: cell.z + z })))
      .sort((a, b) => inFront(a) - inFront(b))
      .find((cell) => {
        if (!isInside(cell) || !isSamePlate(cell, at) || occupantOf(blocks, cell)) return false;
        if (child && Math.hypot(cell.x + 0.5 - child.x, cell.z + 0.5 - child.z) < 1.2) return false;
        const below = blocks[toKey({ ...cell, y: cell.y - 1 })];
        return cell.y === 0 || (below !== undefined && isFloor(typeOf(below)));
      }) ?? null
  );
}
