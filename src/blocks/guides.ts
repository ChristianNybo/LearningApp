import type { BlockMap, BlockType, PlacedBlock } from '../types';
import { fromKey } from '../state/grid';
import { typeOf } from './placed';

/** Models to build after, by tab and with the smallest first. Saved by name. */
export const GUIDE_SHELVES = {
  builds: ['tree', 'robot', 'rocket', 'boat', 'house', 'castle'],
  dinosaurs: ['egg', 'pterosaur', 'stegosaurus', 'longneck', 'trex', 'triceratops'],
  dragons: ['babydragon', 'treasuredragon', 'seadragon', 'threeheads', 'icedragon', 'firedragon'],
  zoo: ['zoogate', 'penguins', 'savanna', 'crocodiles', 'farmyard', 'monkeys'],
} as const;
export type GuideShelf = keyof typeof GUIDE_SHELVES;
export const SHELF_IDS = Object.keys(GUIDE_SHELVES) as GuideShelf[];
export const GUIDE_IDS = [
  ...GUIDE_SHELVES.builds,
  ...GUIDE_SHELVES.dinosaurs,
  ...GUIDE_SHELVES.dragons,
  ...GUIDE_SHELVES.zoo,
] as const;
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

/** One slice of an animal seen from its side or front, from the top row down to the ground. A dot is empty. */
function slice(put: Put, z: number, x0: number, colors: Record<string, BlockType>, rows: string[]) {
  rows.forEach((row, i) =>
    [...row].forEach((letter, x) => {
      if (letter !== '.') put(colors[letter]!, x0 + x, rows.length - 1 - i, z);
    }),
  );
}

/** Fence around an empty yard, with its door in the middle of the front, and room for animals inside. */
function yard(put: Put, fence: BlockType, door: BlockType, corner: BlockType = fence) {
  const [left, right, back, front] = [4, 12, 4, 11];
  for (let x = left; x <= right; x++) {
    for (let z = back; z <= front; z++) {
      const [isSide, isEnd] = [x === left || x === right, z === back || z === front];
      if (isSide && isEnd) put(corner, x, 0, z);
      else if (x === 8 && z === front) put(door, x, 0, z);
      else if (isSide || isEnd) put(fence, x, 0, z);
    }
  }
}

function leafyTree(put: Put, x: number, z: number, height: number) {
  for (let y = 0; y < height; y++) put('log', x, y, z);
  put('leaves', x, height, z);
  for (const [dx, dz] of AROUND) put('leaves', x + dx, height, z + dz);
}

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

  egg: model((put) => {
    for (let x = 7; x <= 9; x++) {
      for (let z = 7; z <= 9; z++) {
        const isCorner = x !== 8 && z !== 8;
        put('snowblock', x, 0, z);
        put(x === 8 && z === 8 ? 'red' : isCorner ? 'pink' : 'snowblock', x, 1, z);
        if (isCorner) put('snowblock', x, 2, z);
      }
      put(x === 8 ? 'red' : 'lamp', x, 3, 8);
    }
    put('red', 8, 2, 8);
    put('red', 8, 3, 9);
    put('red', 8, 4, 8);
  }),
  pterosaur: model((put) => {
    put('rock', 8, 0, 8);
    for (const [dx, dz] of AROUND) put('rock', 8 + dx, 0, 8 + dz);
    for (const y of [1, 2]) put('rock', 8, y, 8);
    for (let z = 6; z <= 9; z++) put('red', 8, 3, z);
    for (let out = 1; out <= 4; out++) {
      for (const x of [8 - out, 8 + out]) {
        put('pink', x, 3, 8);
        if (out < 4) put('pink', x, 3, 7);
      }
    }
    put('red', 8, 4, 9);
    for (const x of [7, 9]) put('lamp', x, 4, 9);
    for (const z of [10, 11]) put('yellow', 8, 4, z);
    put('red', 8, 5, 9);
  }),
  stegosaurus: model((put) => {
    const colors: Record<string, BlockType> = { Y: 'yellow', R: 'red', W: 'snowblock', E: 'blue' };
    slice(put, 8, 3, colors, [
      '....R......',
      '..R.R.R....',
      'W.YYYYY....',
      'YYYYYYYYY..',
      '..YYYYYYYEY',
      '...........',
    ]);
    for (const z of [7, 9]) slice(put, z, 3, colors, ['..YYYYY', '..YYYYY', '..Y...Y']);
  }),
  longneck: model((put) => {
    const colors: Record<string, BlockType> = { B: 'blue', E: 'lamp' };
    slice(put, 8, 3, colors, [
      '........BEB',
      '........B..',
      '........B..',
      '........B..',
      '.......BB..',
      '..BBBBBB...',
      'BBBBBBBB...',
      'B.BBBBBB...',
      '...........',
    ]);
    for (const z of [7, 9]) slice(put, z, 3, colors, ['...BBBB.', '..BBBBBB', '..B....B', '..B....B']);
  }),
  trex: model((put) => {
    const colors: Record<string, BlockType> = { M: 'red', E: 'lamp', T: 'snowblock' };
    slice(put, 8, 2, colors, [
      '........MMM.',
      '........MMMM',
      '........MMTT',
      '......MMM...',
      'MM...MMMM...',
      '.MMMMMMMM...',
      '...MMMMM....',
      '............',
    ]);
    for (const z of [7, 9]) {
      slice(put, z, 2, colors, ['........MEMM', '............', '............', '.....MMMMM', '....MMMM..', '.....MM...', '.....MM...']);
    }
  }),
  triceratops: model((put) => {
    const colors: Record<string, BlockType> = { C: 'copper', R: 'red', H: 'snowblock', E: 'lamp' };
    slice(put, 8, 3, colors, ['.......R...', '..CCCCCRCCH', 'CCCCCCCRCCC', '..CCCCC....', '...........']);
    for (const z of [7, 9]) slice(put, z, 3, colors, ['.......RHH', '..CCCCCRE.', '..CCCCCRC.', '..C...C...', '..C...C...']);
    for (const z of [6, 10]) slice(put, z, 3, colors, ['.......R', '.......R', '........', '........', '........']);
  }),

  babydragon: model((put) => {
    const colors: Record<string, BlockType> = { P: 'pink', Y: 'yellow', W: 'roof', E: 'lamp' };
    slice(put, 8, 5, colors, ['..Y.Y..', '..PPP..', 'W.PPP.W', 'WWPPPWW', '..PPP..', '..PPP..']);
    slice(put, 9, 5, colors, ['..EPE..', '..PYP..', '..PYP..', '..PYP..', '..P.P..']);
    slice(put, 10, 5, colors, ['..P.P..']);
    for (const z of [6, 7]) put('pink', 8, 0, z);
    put('yellow', 8, 0, 5);
  }),
  treasuredragon: model((put) => {
    const TREASURE = ['gold', 'silver', 'gold', 'copper'] as const;
    for (let x = 5; x <= 11; x++) {
      for (let z = 6; z <= 10; z++) {
        const isBody = x === 5 || x === 11 || z === 6 || z === 10;
        put(isBody ? 'roof' : TREASURE[(x + 2 * z) % 4]!, x, 0, z);
      }
    }
    // The body lies around the treasure, with the tip of the tail beside the head.
    for (let x = 5; x <= 10; x++) put('roof', x, 1, 6);
    for (const x of [6, 8, 10]) put('yellow', x, 2, 6);
    put('yellow', 11, 1, 10);
    for (const x of [8, 9]) put('gold', x, 1, 8);
    put('star', 8, 2, 8);
    for (const y of [1, 2]) for (const z of [9, 10]) put('roof', 5, y, z);
    for (const x of [5, 6, 7]) for (const z of [9, 10]) put(x === 6 && z === 10 ? 'lamp' : 'roof', x, 3, z);
    put('pink', 7, 2, 10);
    for (const z of [9, 10]) put('yellow', 5, 4, z);
  }),
  seadragon: model((put) => {
    const colors: Record<string, BlockType> = { B: 'yellow', R: 'red', E: 'lamp', W: 'water' };
    slice(put, 8, 2, colors, [
      '.......R....',
      '.......BBBB.',
      '.......BBBB.',
      '...R...BB...',
      'R.BBB..BB...',
      'B.B.B..BB...',
      'BWBWBWWBBWWW',
    ]);
    for (const z of [7, 9]) slice(put, z, 2, colors, ['........E', '........BB', '', '', '', 'WWWWWWWWWWWW']);
  }),
  threeheads: model((put) => {
    const colors: Record<string, BlockType> = { G: 'blue', Y: 'yellow', E: 'lamp', R: 'red' };
    slice(put, 8, 3, colors, [
      '....Y.Y....',
      'Y.Y.GGG.Y.Y',
      'GGG..G..GGG',
      '.GG..G..GG.',
      '..GGGGGGG..',
      '...GGGGG...',
      '...GGGGG...',
    ]);
    slice(put, 9, 3, colors, ['....EGE....', 'EGE.....EGE', '', '....YYY....', '...GYYYG...', '...G...G...']);
    slice(put, 10, 3, colors, ['.....R.....', '.R.......R.', '', '', '', '']);
    slice(put, 7, 3, colors, ['....GGG....', '....GGG....']);
    for (const z of [5, 6]) put('blue', 8, 0, z);
  }),
  icedragon: model((put) => {
    const colors: Record<string, BlockType> = { S: 'snowblock', I: 'ice', E: 'blue' };
    slice(put, 8, 2, colors, [
      '.......I....',
      '.......SSSS.',
      '.......SSSII',
      '..I.I.SS....',
      'S.SSSSSS....',
      'SSSSSSS.....',
      '',
      '',
    ]);
    for (const z of [7, 9]) slice(put, z, 2, colors, ['........E', '........SS', '', '..SSSSS', '..SSSSS', '..S...S', '..S...S']);
    // Wide wings that stand straight out.
    for (const side of [-1, 1]) {
      ['...III', '...III', '...II', '...I'].forEach((row, out) => slice(put, 8 + side * (out + 2), 2, colors, [row, '', '', '']));
    }
  }),
  firedragon: model((put) => {
    const colors: Record<string, BlockType> = { R: 'red', Y: 'yellow', C: 'copper', E: 'lamp' };
    slice(put, 8, 1, colors, [
      '.......RRRR...',
      '.......RRRCYYC',
      '.......RR.....',
      'Y....RRRR.....',
      'RR.RRRRRR.....',
      '.RRRRRRR......',
      '',
    ]);
    for (const z of [7, 9]) slice(put, z, 1, colors, ['.......Y', '.......RE', '', '', '....RRRR', '...RRRRR', '....RRR', '....RRR']);
    // Wings that are lifted, one step higher for each step out.
    for (const side of [-1, 1]) {
      slice(put, 8 + side * 2, 1, colors, ['...CCC', '....CC', '', '', '']);
      slice(put, 8 + side * 3, 1, colors, ['...CC', '...CCC', '', '', '', '']);
      slice(put, 8 + side * 4, 1, colors, ['..CCC', '', '', '', '', '']);
    }
  }),

  zoogate: model((put) => {
    for (const x of [5, 11]) {
      for (let y = 0; y <= 3; y++) for (const z of [7, 8]) put('brick', x, y, z);
      put('lamp', x, 4, 8);
    }
    for (let x = 6; x <= 10; x++) {
      put(x === 6 || x === 10 ? 'bars' : 'bardoor', x, 0, 8);
      put('rainbow', x, 3, 8);
    }
    put('pawsign', 8, 4, 8);
    for (const x of [2, 3, 4, 12, 13, 14]) put('hedge', x, 0, 8);
    for (const x of [3, 5, 11, 13]) put('flower', x, 0, 10);
  }),
  penguins: model((put) => {
    yard(put, 'bars', 'bardoor', 'ice');
    put('pawsign', 10, 0, 12);
    for (const x of [5, 6, 7]) put('snowblock', x, 0, 5);
    for (const x of [5, 6]) put('snowblock', x, 0, 6);
    put('ice', 5, 1, 5);
    for (const x of [9, 10, 11]) for (const z of [6, 7]) put('water', x, 0, z);
  }),
  savanna: model((put) => {
    yard(put, 'bars', 'bardoor', 'sandstone');
    put('pawsign', 10, 0, 12);
    for (const [x, z] of [[5, 5], [6, 5], [5, 6]] as const) put('sandstone', x, 0, z);
    put('sandstone', 5, 1, 5);
    leafyTree(put, 9, 6, 2);
    for (const x of [10, 11]) put('water', x, 0, 9);
    put('hay', 5, 0, 9);
    put('cactus', 11, 0, 5);
  }),
  crocodiles: model((put) => {
    yard(put, 'bars', 'bardoor', 'rock');
    put('pawsign', 10, 0, 12);
    for (let x = 6; x <= 10; x++) for (const z of [6, 7]) put('water', x, 0, z);
    for (const x of [7, 8, 9]) put('water', x, 0, 8);
    for (const [x, z] of [[5, 5], [11, 5], [11, 8]] as const) put('jungle', x, 0, z);
    for (const x of [5, 11]) put('rock', x, 0, 6);
  }),
  farmyard: model((put) => {
    yard(put, 'whitefence', 'gate');
    for (const x of [5, 7]) for (const z of [5, 7]) for (const y of [0, 1]) put('log', x, y, z);
    for (let x = 5; x <= 7; x++) {
      put('redslope:2', x, 2, 5);
      put('red', x, 2, 6);
      put('redslope', x, 2, 7);
    }
    for (const x of [10, 11]) put('hay', x, 0, 5);
    put('hay', 11, 1, 5);
    for (const z of [8, 9]) put('water', 11, 0, z);
    for (const x of [6, 10]) put('flower', x, 0, 13);
  }),
  monkeys: model((put) => {
    yard(put, 'bars', 'bardoor', 'log');
    put('pawsign', 10, 0, 12);
    for (const x of [6, 10]) leafyTree(put, x, 6, 3);
    for (const x of [7, 8, 9]) put('wood', x, 2, 6);
    for (const [x, z] of [[5, 9], [11, 9], [8, 5], [5, 5]] as const) put('jungle', x, 0, z);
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
