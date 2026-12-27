import type { BlockMap, BlockType, PlacedBlock } from '../types';
import { fromKey } from '../state/grid';
import { typeOf } from './placed';

/** Models to build after, smallest first. Saved by name. */
export const GUIDE_IDS = ['tree', 'robot', 'rocket', 'boat', 'house', 'castle'] as const;
export type GuideId = (typeof GUIDE_IDS)[number];

type Put = (block: PlacedBlock, x: number, y: number, z: number) => void;

function model(build: (put: Put) => void): BlockMap {
  const blocks: BlockMap = {};
  build((block, x, y, z) => {
    blocks[`${x},${y},${z}`] = block;
  });
  return blocks;
}

/** The four sides of a cell, with the turn that makes a slope there rise towards the middle. */
const AROUND = [
  [0, 1, ''],
  [1, 0, ':1'],
  [0, -1, ':2'],
  [-1, 0, ':3'],
] as const;

/** Fronts look towards +z, which is where the camera starts. */
export const GUIDES: Record<GuideId, BlockMap> = {
  tree: model((put) => {
    for (let y = 0; y < 3; y++) put('log', 8, y, 8);
    for (let x = 7; x <= 9; x++) for (let z = 7; z <= 9; z++) put('leaves', x, 3, z);
    put('leaves', 8, 4, 8);
    for (const [dx, dz] of AROUND) put('leaves', 8 + dx, 4, 8 + dz);
    put('leaves', 8, 5, 8);
    put('flower', 6, 0, 9);
    put('flower', 10, 0, 10);
  }),
  robot: model((put) => {
    for (const x of [7, 9]) for (const y of [0, 1]) put('blue', x, y, 8);
    for (const y of [2, 3]) {
      for (let x = 7; x <= 9; x++) put('red', x, y, 8);
      for (const x of [6, 10]) put('yellow', x, y, 8);
    }
    for (let x = 7; x <= 9; x++) {
      put(x === 8 ? 'blue' : 'lamp', x, 4, 8);
      put('blue', x, 5, 8);
    }
    put('star', 8, 6, 8);
  }),
  rocket: model((put) => {
    for (let x = 7; x <= 9; x++) for (let z = 7; z <= 9; z++) put(x !== 8 && z !== 8 ? 'red' : 'stone', x, 0, z);
    for (let y = 1; y <= 3; y++) {
      put('blue', 8, y, 8);
      for (const [dx, dz] of AROUND) put(y === 2 && dz === 1 ? 'glass' : 'blue', 8 + dx, y, 8 + dz);
    }
    put('red', 8, 4, 8);
    for (const [dx, dz, turn] of AROUND) put(`redslope${turn}` as PlacedBlock, 8 + dx, 4, 8 + dz);
    put('red', 8, 5, 8);
    put('star', 8, 6, 8);
  }),
  boat: model((put) => {
    for (let x = 6; x <= 10; x++) {
      for (let z = 7; z <= 9; z++) put('wood', x, 0, z);
      for (const z of [7, 9]) put('wood', x, 1, z);
    }
    for (const x of [5, 11]) for (const y of [0, 1]) put('wood', x, y, 8);
    for (let y = 1; y <= 5; y++) put('log', 7, y, 8);
    for (let y = 3; y <= 5; y++) for (let x = 8; x <= 13 - y; x++) put('yellow', x, y, 8);
  }),
  house: model((put) => {
    const [x0, z0] = [5, 6];
    for (let x = 0; x < 6; x++) {
      for (let z = 0; z < 4; z++) {
        const isEnd = x === 0 || x === 5;
        const isFront = z === 3;
        if (!isEnd && z > 0 && !isFront) continue;
        put(x === 2 && isFront ? 'door' : 'brick', x0 + x, 0, z0 + z);
        put(!isEnd && x !== 2 && x !== 3 ? 'glass' : 'brick', x0 + x, 1, z0 + z);
      }
      put('roofslope', x0 + x, 2, z0 + 3);
      put('roofslope', x0 + x, 3, z0 + 2);
      put('roofslope:2', x0 + x, 3, z0 + 1);
      put('roofslope:2', x0 + x, 2, z0);
    }
    for (const x of [0, 5]) for (const z of [1, 2]) put('brick', x0 + x, 2, z0 + z);
  }),
  castle: model((put) => {
    const [low, high] = [4, 12];
    for (let x = low; x <= high; x++) {
      for (let z = low; z <= high; z++) {
        const [isSide, isEnd] = [x === low || x === high, z === low || z === high];
        if (!isSide && !isEnd) continue;
        const isGate = x === 8 && z === high;
        put(isGate ? 'door' : 'stone', x, 0, z);
        put(isGate ? 'gold' : 'stone', x, 1, z);
        if (isSide && isEnd) {
          put('stone', x, 2, z);
          put('stone', x, 3, z);
          put('banner', x, 4, z);
        } else if ((x + z) % 2 === 0) put('stone', x, 2, z);
      }
    }
  }),
};

/** The blocks of a model that are still missing. */
export function ghostsOf(guide: GuideId | undefined, blocks: BlockMap): BlockMap {
  if (!guide) return {};
  return Object.fromEntries(Object.entries(GUIDES[guide]).filter(([key]) => blocks[key] === undefined));
}

/** Models are built from the bottom, so only the lowest layer with something missing is open. */
export function openGhosts(ghosts: BlockMap): BlockMap {
  const lowest = Math.min(...Object.keys(ghosts).map((key) => fromKey(key).y));
  return Object.fromEntries(Object.entries(ghosts).filter(([key]) => fromKey(key).y === lowest));
}

export const typesIn = (blocks: BlockMap): BlockType[] => [...new Set(Object.values(blocks).map(typeOf))];

export const sizeOf = (guide: GuideId) => Object.keys(GUIDES[guide]).length;
