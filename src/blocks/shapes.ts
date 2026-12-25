import type { Turn } from '../types';

/**
 * Blocks that are not whole cubes. Positions go from 0 to 1 within the cell. Without a turn,
 * the low side faces +z and the high side faces -z. Each turn is a quarter to the left.
 */
export const SHAPES = ['slope', 'slopeouter', 'slopeinner', 'stairs', 'stairsouter', 'stairsinner'] as const;
export type Shape = (typeof SHAPES)[number];

/**
 * How a corner joins two sides, the one of its own turn and the one of the next turn. Outer
 * corners go around the outside of a house, and inner ones fill the bend of an L.
 */
const CORNERS: Partial<Record<Shape, (a: number, b: number) => number>> = {
  slopeouter: Math.min,
  slopeinner: Math.max,
  stairsouter: Math.min,
  stairsinner: Math.max,
};
const isStairs = (shape: Shape) => shape.startsWith('stairs');
export const isCorner = (shape: Shape) => CORNERS[shape] !== undefined;

export type Point3 = readonly [x: number, y: number, z: number];

/** A flat piece of the surface, given by three of its corners as seen from outside. */
export interface Face {
  image: 'side' | 'top';
  topLeft: Point3;
  topRight: Point3;
  bottomLeft: Point3;
  /** The part of the image that is used: left, top, right, bottom. */
  crop?: readonly [number, number, number, number];
  /** Triangles leave out one of the four corners. */
  without?: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
}

// Upright and level rectangles, each showing the part of the picture that belongs there.
const back = (x0: number, x1: number, y0: number, y1: number): Face => ({
  image: 'side', topLeft: [x1, y1, 0], topRight: [x0, y1, 0], bottomLeft: [x1, y0, 0], crop: [1 - x1, 1 - y1, 1 - x0, 1 - y0],
});
const front = (x0: number, x1: number, y0: number, y1: number, z: number): Face => ({
  image: 'side', topLeft: [x0, y1, z], topRight: [x1, y1, z], bottomLeft: [x0, y0, z], crop: [x0, 1 - y1, x1, 1 - y0],
});
const left = (z0: number, z1: number, y0: number, y1: number): Face => ({
  image: 'side', topLeft: [0, y1, z0], topRight: [0, y1, z1], bottomLeft: [0, y0, z0], crop: [z0, 1 - y1, z1, 1 - y0],
});
const right = (z0: number, z1: number, y0: number, y1: number, x: number): Face => ({
  image: 'side', topLeft: [x, y1, z1], topRight: [x, y1, z0], bottomLeft: [x, y0, z1], crop: [1 - z1, 1 - y1, 1 - z0, 1 - y0],
});
const top = (x0: number, x1: number, z0: number, z1: number, y: number): Face => ({
  image: 'top', topLeft: [x0, y, z0], topRight: [x1, y, z0], bottomLeft: [x0, y, z1], crop: [x0, z0, x1, z1],
});

const BACK = back(0, 1, 0, 1);
const BOTTOM: Face = { image: 'side', topLeft: [0, 0, 1], topRight: [1, 0, 1], bottomLeft: [0, 0, 0] };
/** The sides of a slope, cut off along the roof. */
const LEFT_EDGE: Face = { ...left(0, 1, 0, 1), without: 'topRight' };
const RIGHT_EDGE: Face = { ...right(0, 1, 0, 1, 1), without: 'topLeft' };
/** Roof surfaces that fall towards +z and towards +x. */
const ROOF: Face = { image: 'top', topLeft: [0, 1, 0], topRight: [1, 1, 0], bottomLeft: [0, 0, 1] };
const SIDE_ROOF: Face = { image: 'top', topLeft: [0, 1, 1], topRight: [0, 1, 0], bottomLeft: [1, 0, 1] };

const FACES: Record<Shape, Face[]> = {
  slope: [BACK, BOTTOM, LEFT_EDGE, RIGHT_EDGE, ROOF],
  slopeouter: [
    BOTTOM,
    LEFT_EDGE,
    { ...BACK, without: 'topLeft' },
    { ...ROOF, without: 'topRight' },
    { ...SIDE_ROOF, without: 'topLeft' },
  ],
  slopeinner: [
    BOTTOM,
    BACK,
    left(0, 1, 0, 1),
    RIGHT_EDGE,
    { ...front(0, 1, 0, 1, 1), without: 'topRight' },
    { ...ROOF, without: 'bottomLeft' },
    { ...SIDE_ROOF, without: 'bottomRight' },
  ],
  stairs: [
    BACK,
    BOTTOM,
    left(0, 0.5, 0, 1),
    left(0.5, 1, 0, 0.5),
    right(0, 0.5, 0, 1, 1),
    right(0.5, 1, 0, 0.5, 1),
    top(0, 1, 0, 0.5, 1),
    front(0, 1, 0.5, 1, 0.5),
    top(0, 1, 0.5, 1, 0.5),
    front(0, 1, 0, 0.5, 1),
  ],
  // A low step all the way, with a small one on top in the corner.
  stairsouter: [
    BOTTOM,
    back(0, 1, 0, 0.5),
    left(0, 1, 0, 0.5),
    right(0, 1, 0, 0.5, 1),
    front(0, 1, 0, 0.5, 1),
    top(0.5, 1, 0, 0.5, 0.5),
    top(0, 1, 0.5, 1, 0.5),
    back(0, 0.5, 0.5, 1),
    left(0, 0.5, 0.5, 1),
    right(0, 0.5, 0.5, 1, 0.5),
    front(0, 0.5, 0.5, 1, 0.5),
    top(0, 0.5, 0, 0.5, 1),
  ],
  // High everywhere but in one corner.
  stairsinner: [
    BOTTOM,
    BACK,
    left(0, 1, 0, 1),
    right(0, 0.5, 0, 1, 1),
    right(0.5, 1, 0, 0.5, 1),
    front(0, 0.5, 0, 1, 1),
    front(0.5, 1, 0, 0.5, 1),
    top(0, 1, 0, 0.5, 1),
    top(0, 0.5, 0.5, 1, 1),
    front(0.5, 1, 0.5, 1, 0.5),
    right(0.5, 1, 0.5, 1, 0.5),
    top(0.5, 1, 0.5, 1, 0.5),
  ],
};

export function turnPoint([x, y, z]: Point3, turn: Turn): Point3 {
  let point: Point3 = [x, y, z];
  for (let i = 0; i < turn; i++) point = [point[2], point[1], 1 - point[0]];
  return point;
}

export const facesOf = (shape: Shape, turn: Turn = 0): Face[] =>
  FACES[shape].map((face) => ({
    ...face,
    topLeft: turnPoint(face.topLeft, turn),
    topRight: turnPoint(face.topRight, turn),
    bottomLeft: turnPoint(face.bottomLeft, turn),
  }));

/** Points straight out from a face. Not scaled to length 1. */
export function normalOf({ topLeft: a, topRight: b, bottomLeft: c }: Face): Point3 {
  const [rx, ry, rz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [dx, dy, dz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [dy * rz - dz * ry, dz * rx - dx * rz, dx * ry - dy * rx];
}

/** How far a place in the cell is from the low side, from 0 to 1. */
function climbed(turn: Turn, x: number, z: number) {
  return [1 - z, 1 - x, z, x][turn]!;
}

/** Height to walk at. Stairs are walked like a ramp, which is smooth to look at. */
export function walkHeight(shape: Shape, turn: Turn, x: number, z: number): number {
  const along = climbed(turn, x, z);
  const join = CORNERS[shape];
  return join ? join(along, climbed(((turn + 1) % 4) as Turn, x, z)) : along;
}

/** Height of the visible surface above the floor of the cell. */
export function surfaceHeight(shape: Shape, turn: Turn, x: number, z: number): number {
  const height = walkHeight(shape, turn, x, z);
  return isStairs(shape) ? (height < 0.5 ? 0.5 : 1) : height;
}
