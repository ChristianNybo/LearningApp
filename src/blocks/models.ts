import type { BlockType, Turn } from '../types';
import { traitsOf } from './catalog';
import { SIDES } from './links';
import { turnPoint } from './shapes';

/**
 * Fences, signs and animals are built from small coloured boxes. Positions are in blocks, measured
 * from the corner of the cell. Figures look towards +z, and longer ones reach back towards -z.
 */
export type Box = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: string];

const EYE = '#1f2530';

/** Both sides of something symmetric, mirrored around the middle of the figure. */
const pair = ([x0, y0, z0, x1, y1, z1, color]: Box, middle = 0.5): Box[] => [
  [x0, y0, z0, x1, y1, z1, color],
  [2 * middle - x1, y0, z0, 2 * middle - x0, y1, z1, color],
];

/** A box cut into stripes along one axis. */
function striped([x0, y0, z0, x1, y1, z1]: Box, axis: 'y' | 'z', colors: string[]): Box[] {
  const [from, to] = axis === 'z' ? [z0, z1] : [y0, y1];
  const at = (i: number) => from + ((to - from) * i) / colors.length;
  return colors.map((color, i) => (axis === 'z' ? [x0, y0, at(i), x1, y1, at(i + 1), color] : [x0, at(i), z0, x1, at(i + 1), z1, color]));
}

const [GREY, DARK_GREY] = ['#9aa5b1', '#7f8a97'];
const [YELLOW, SPOT] = ['#f0c04a', '#a8642a'];
const [WHITE, BLACK] = ['#f7f7f5', '#2b2f36'];
const [GOLDEN, MANE] = ['#e3aa45', '#9a5623'];
const [BROWN, TAN] = ['#8a5631', '#e9bd8c'];
const [PINK, DARK_PINK] = ['#f6a5b5', '#e07f95'];
const ORANGE = '#ff9a2e';

const FIGURES: Partial<Record<BlockType, Box[]>> = {
  elephant: [
    ...pair([0.4, 0, -1.6, 0.8, 0.7, -1.15, DARK_GREY], 1),
    ...pair([0.4, 0, -0.4, 0.8, 0.7, 0.05, DARK_GREY], 1),
    [0.35, 0.7, -1.7, 1.65, 1.9, 0.1, GREY],
    [0.95, 0.9, -1.8, 1.05, 1.5, -1.7, DARK_GREY],
    [0.5, 0.95, 0.1, 1.5, 1.95, 0.7, GREY],
    ...pair([0.08, 0.95, 0.25, 0.5, 1.8, 0.38, DARK_GREY], 1),
    [0.85, 0.2, 0.7, 1.15, 1.4, 0.95, GREY],
    ...pair([0.6, 0.95, 0.7, 0.73, 1.08, 0.95, WHITE], 1),
    ...pair([0.6, 1.5, 0.7, 0.73, 1.64, 0.73, EYE], 1),
  ],
  giraffe: [
    ...pair([0.2, 0, -0.8, 0.38, 1.5, -0.6, YELLOW]),
    ...pair([0.2, 0, 0.1, 0.38, 1.5, 0.3, YELLOW]),
    ...striped([0.18, 1.5, -0.85, 0.82, 1.75, 0.35, ''], 'z', [YELLOW, SPOT, YELLOW, SPOT, YELLOW]),
    ...striped([0.18, 1.75, -0.85, 0.82, 2.0, 0.35, ''], 'z', [SPOT, YELLOW, SPOT, YELLOW, SPOT]),
    [0.18, 2.0, -0.85, 0.82, 2.2, 0.35, YELLOW],
    [0.46, 1.3, -0.95, 0.54, 2.0, -0.85, SPOT],
    ...striped([0.36, 2.2, 0.05, 0.64, 3.3, 0.35, ''], 'y', [SPOT, YELLOW, SPOT, YELLOW, SPOT, YELLOW]),
    [0.3, 3.3, 0.05, 0.7, 3.7, 0.65, YELLOW],
    [0.35, 3.3, 0.65, 0.65, 3.52, 0.88, TAN],
    ...pair([0.36, 3.7, 0.2, 0.44, 3.9, 0.28, SPOT]),
    ...pair([0.12, 3.5, 0.12, 0.3, 3.62, 0.24, YELLOW]),
    ...pair([0.34, 3.54, 0.65, 0.42, 3.64, 0.68, EYE]),
  ],
  lion: [
    ...pair([0.26, 0, -0.72, 0.42, 0.34, -0.54, GOLDEN]),
    ...pair([0.26, 0, 0.08, 0.42, 0.34, 0.26, GOLDEN]),
    [0.24, 0.34, -0.75, 0.76, 0.8, 0.3, GOLDEN],
    [0.46, 0.6, -0.92, 0.54, 0.68, -0.75, GOLDEN],
    [0.42, 0.56, -1.0, 0.58, 0.72, -0.92, MANE],
    [0.08, 0.2, 0.3, 0.92, 1.0, 0.56, MANE],
    [0.24, 0.32, 0.56, 0.76, 0.84, 0.82, GOLDEN],
    [0.36, 0.34, 0.82, 0.64, 0.56, 0.93, TAN],
    [0.44, 0.48, 0.93, 0.56, 0.56, 0.95, EYE],
    ...pair([0.31, 0.62, 0.82, 0.4, 0.73, 0.85, EYE]),
  ],
  zebra: [
    ...pair([0.24, 0, -0.75, 0.4, 0.7, -0.57, WHITE]),
    ...pair([0.24, 0, 0.08, 0.4, 0.7, 0.26, WHITE]),
    ...striped([0.2, 0.7, -0.8, 0.8, 1.28, 0.3, ''], 'z', [WHITE, BLACK, WHITE, BLACK, WHITE, BLACK, WHITE, BLACK, WHITE]),
    [0.46, 0.7, -0.9, 0.54, 1.2, -0.8, BLACK],
    ...striped([0.33, 1.28, 0.02, 0.67, 1.7, 0.36, ''], 'y', [BLACK, WHITE, BLACK, WHITE]),
    [0.32, 1.42, 0.36, 0.68, 1.82, 0.72, WHITE],
    [0.34, 1.42, 0.72, 0.66, 1.68, 0.9, BLACK],
    [0.44, 1.7, 0.02, 0.56, 1.92, 0.36, BLACK],
    ...pair([0.33, 1.82, 0.4, 0.42, 1.96, 0.48, WHITE]),
    ...pair([0.36, 1.7, 0.72, 0.44, 1.79, 0.75, EYE]),
  ],
  monkey: [
    [0.46, 0.04, 0.08, 0.54, 0.5, 0.16, BROWN],
    [0.46, 0.04, 0.16, 0.54, 0.12, 0.3, BROWN],
    [0.32, 0.04, 0.3, 0.68, 0.5, 0.58, BROWN],
    [0.38, 0.1, 0.58, 0.62, 0.44, 0.61, TAN],
    ...pair([0.2, 0.08, 0.36, 0.32, 0.46, 0.54, BROWN]),
    ...pair([0.28, 0, 0.61, 0.44, 0.12, 0.84, BROWN]),
    [0.25, 0.5, 0.26, 0.75, 0.96, 0.66, BROWN],
    ...pair([0.12, 0.62, 0.4, 0.25, 0.82, 0.52, TAN]),
    [0.32, 0.54, 0.66, 0.68, 0.84, 0.7, TAN],
    ...pair([0.38, 0.7, 0.7, 0.46, 0.79, 0.72, EYE]),
    [0.42, 0.59, 0.7, 0.58, 0.63, 0.72, BROWN],
  ],
  penguin: [
    ...pair([0.3, 0, 0.42, 0.46, 0.06, 0.76, ORANGE]),
    [0.27, 0.06, 0.34, 0.73, 0.6, 0.62, BLACK],
    [0.33, 0.08, 0.62, 0.67, 0.58, 0.67, WHITE],
    ...pair([0.18, 0.18, 0.4, 0.27, 0.56, 0.58, BLACK]),
    [0.3, 0.6, 0.36, 0.7, 0.92, 0.64, BLACK],
    ...pair([0.33, 0.68, 0.64, 0.45, 0.84, 0.66, WHITE]),
    ...pair([0.37, 0.73, 0.66, 0.43, 0.8, 0.68, EYE]),
    [0.45, 0.66, 0.64, 0.55, 0.74, 0.8, ORANGE],
  ],
  cow: [
    ...pair([0.2, 0, -0.75, 0.38, 0.55, -0.55, WHITE]),
    ...pair([0.2, 0, 0.05, 0.38, 0.55, 0.25, WHITE]),
    [0.38, 0.45, -0.5, 0.62, 0.55, -0.2, PINK],
    ...striped([0.14, 0.55, -0.8, 0.86, 1.2, 0.3, ''], 'z', [WHITE, BLACK, BLACK, WHITE, WHITE, BLACK, WHITE]),
    [0.46, 0.6, -0.88, 0.54, 1.15, -0.8, BLACK],
    [0.27, 0.8, 0.3, 0.73, 1.3, 0.7, WHITE],
    [0.27, 0.78, 0.7, 0.73, 1.0, 0.86, PINK],
    ...pair([0.36, 0.86, 0.86, 0.43, 0.93, 0.88, DARK_PINK]),
    ...pair([0.12, 1.06, 0.42, 0.27, 1.18, 0.54, BLACK]),
    ...pair([0.3, 1.3, 0.42, 0.38, 1.44, 0.5, TAN]),
    ...pair([0.33, 1.08, 0.7, 0.42, 1.18, 0.73, EYE]),
  ],
  pig: [
    ...pair([0.27, 0, 0.12, 0.42, 0.2, 0.27, DARK_PINK]),
    ...pair([0.27, 0, 0.48, 0.42, 0.2, 0.63, DARK_PINK]),
    [0.23, 0.2, 0.08, 0.77, 0.66, 0.66, PINK],
    [0.46, 0.46, 0.0, 0.54, 0.56, 0.08, DARK_PINK],
    [0.28, 0.28, 0.66, 0.72, 0.72, 0.9, PINK],
    [0.39, 0.34, 0.9, 0.61, 0.5, 0.98, DARK_PINK],
    ...pair([0.28, 0.72, 0.7, 0.4, 0.84, 0.78, DARK_PINK]),
    ...pair([0.33, 0.54, 0.9, 0.41, 0.63, 0.92, EYE]),
  ],
  pawsign: [
    [0.44, 0, 0.46, 0.56, 0.4, 0.58, BROWN],
    [0.06, 0.4, 0.44, 0.94, 0.98, 0.58, '#d99a55'],
    [0.38, 0.48, 0.58, 0.62, 0.66, 0.61, '#5b3420'],
    ...pair([0.26, 0.64, 0.58, 0.36, 0.76, 0.61, '#5b3420']),
    [0.44, 0.74, 0.58, 0.56, 0.88, 0.61, '#5b3420'],
  ],
};

/** Turns a box that reaches from the middle towards -z so that it reaches towards another side. */
function towards(side: number, boxes: Box[]): Box[] {
  // Sides go clockwise, and turns go the other way.
  return boxes.map((box) => turnBox(box, ((4 - side) % 4) as Turn));
}

/** Makes one half of a straight fence, from the middle of the cell to its -z side. */
const ARMS: Partial<Record<BlockType, Box[]>> = {
  woodfence: [
    [0.45, 0.28, 0, 0.55, 0.42, 0.4, '#c98a4b'],
    [0.45, 0.6, 0, 0.55, 0.74, 0.4, '#c98a4b'],
  ],
  whitefence: [
    [0.47, 0.24, 0, 0.53, 0.32, 0.42, '#e4e8ec'],
    [0.47, 0.56, 0, 0.53, 0.64, 0.42, '#e4e8ec'],
    [0.42, 0.06, 0.05, 0.47, 0.78, 0.19, '#ffffff'],
    [0.42, 0.06, 0.25, 0.47, 0.78, 0.39, '#ffffff'],
  ],
  hedge: [
    [0.25, 0, 0, 0.75, 0.62, 0.25, '#3a8f31'],
    [0.25, 0.62, 0, 0.75, 0.86, 0.25, '#56b548'],
  ],
  bars: [
    [0.44, 0, 0, 0.56, 0.1, 0.44, '#5d6772'],
    [0.44, 0.9, 0, 0.56, 1, 0.44, '#5d6772'],
    [0.47, 0.1, 0.04, 0.53, 0.9, 0.1, '#8b96a2'],
    [0.47, 0.1, 0.24, 0.53, 0.9, 0.3, '#8b96a2'],
  ],
};

const POSTS: Partial<Record<BlockType, Box[]>> = {
  woodfence: [[0.4, 0, 0.4, 0.6, 0.9, 0.6, '#a56a35']],
  whitefence: [[0.42, 0, 0.42, 0.58, 0.88, 0.58, '#ffffff']],
  hedge: [
    [0.25, 0, 0.25, 0.75, 0.62, 0.75, '#3a8f31'],
    [0.25, 0.62, 0.25, 0.75, 0.86, 0.75, '#56b548'],
  ],
  bars: [[0.44, 0, 0.44, 0.56, 1, 0.56, '#5d6772']],
};

/** Gates reach across the whole cell, here from left to right. */
const GATES: Partial<Record<BlockType, Box[]>> = {
  gate: [
    ...pair([0, 0, 0.42, 0.14, 0.95, 0.58, '#a56a35']),
    ...pair([0.18, 0.12, 0.47, 0.32, 0.8, 0.53, '#e0a968']),
    ...pair([0.35, 0.12, 0.47, 0.49, 0.8, 0.53, '#e0a968']),
    [0.16, 0.24, 0.53, 0.84, 0.34, 0.57, '#a56a35'],
    [0.16, 0.58, 0.53, 0.84, 0.68, 0.57, '#a56a35'],
    [0.72, 0.42, 0.53, 0.8, 0.5, 0.58, '#ffd22e'],
  ],
  bardoor: [
    ...pair([0, 0, 0.42, 0.12, 1, 0.58, '#d99a1c']),
    [0.12, 0.9, 0.44, 0.88, 1, 0.56, '#d99a1c'],
    [0.12, 0.04, 0.46, 0.88, 0.12, 0.54, '#d99a1c'],
    ...pair([0.2, 0.12, 0.47, 0.26, 0.9, 0.53, '#8b96a2']),
    ...pair([0.36, 0.12, 0.47, 0.42, 0.9, 0.53, '#8b96a2']),
    [0.7, 0.42, 0.53, 0.82, 0.56, 0.6, '#ffd22e'],
  ],
};

export function turnBox([x0, y0, z0, x1, y1, z1, color]: Box, turn: Turn): Box {
  const [a, b] = [turnPoint([x0, y0, z0], turn), turnPoint([x1, y1, z1], turn)];
  return [Math.min(a[0], b[0]), y0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), y1, Math.max(a[2], b[2]), color];
}

const LEFT_AND_RIGHT = 2 + 8;
/** A fence on its own is shown as a straight piece, so it looks like a fence and not like a pole. */
const shownLinks = (links: number) => links || LEFT_AND_RIGHT;
/** Gates follow the fence they stand in. */
const gateTurn = (links: number): Turn => (links & (1 + 4) && !(links & LEFT_AND_RIGHT) ? 1 : 0);

/** The boxes of a fence, sign or animal before it is turned, or null for all other blocks. */
export function modelOf(type: BlockType, links = 0): Box[] | null {
  const figure = FIGURES[type];
  if (figure) return figure;
  const gate = GATES[type];
  if (gate) return gate.map((box) => turnBox(box, gateTurn(links)));
  const arm = ARMS[type];
  if (!arm) return null;
  return [...POSTS[type]!, ...SIDES.flatMap(({ bit }, side) => (shownLinks(links) & bit ? towards(side, arm) : []))];
}

const SLAB: Box = [0.35, 0, 0, 0.65, 1, 0.5, ''];
const PADDING = 0.04;

/** Slightly larger than what is seen, so that fingers can hit it. */
export function touchBoxes(type: BlockType, turn: Turn, links: number): Box[] {
  if (traitsOf(type).model === 'fence') {
    const sides = GATES[type] ? (gateTurn(links) ? 1 + 4 : LEFT_AND_RIGHT) : shownLinks(links);
    return SIDES.flatMap(({ bit }, side) => (sides & bit ? towards(side, [SLAB]) : []));
  }
  return (modelOf(type) ?? []).map((box) => {
    const [x0, y0, z0, x1, y1, z1, color] = turnBox(box, turn);
    return [x0 - PADDING, y0 - PADDING, z0 - PADDING, x1 + PADDING, y1 + PADDING, z1 + PADDING, color];
  });
}
