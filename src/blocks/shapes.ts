import type { Turn } from '../types';

/**
 * Blocks that are not whole cubes. Positions go from 0 to 1 within the cell. Without a turn,
 * the low side faces +z and the high side faces -z. Each turn is a quarter to the left.
 */
export type Shape = 'slope' | 'stairs';

export type Point3 = readonly [x: number, y: number, z: number];

/** A flat piece of the surface, given by three of its corners as seen from outside. */
export interface Face {
  image: 'side' | 'top';
  topLeft: Point3;
  topRight: Point3;
  bottomLeft: Point3;
  /** The part of the image that is used: left, top, right, bottom. */
  crop?: readonly [number, number, number, number];
  /** Triangles leave out one of the upper corners. */
  without?: 'topLeft' | 'topRight';
}

const BACK: Face = { image: 'side', topLeft: [1, 1, 0], topRight: [0, 1, 0], bottomLeft: [1, 0, 0] };
const BOTTOM: Face = { image: 'side', topLeft: [0, 0, 1], topRight: [1, 0, 1], bottomLeft: [0, 0, 0] };

const FACES: Record<Shape, Face[]> = {
  slope: [
    BACK,
    BOTTOM,
    { image: 'side', topLeft: [0, 1, 0], topRight: [0, 1, 1], bottomLeft: [0, 0, 0], without: 'topRight' },
    { image: 'side', topLeft: [1, 1, 1], topRight: [1, 1, 0], bottomLeft: [1, 0, 1], without: 'topLeft' },
    { image: 'top', topLeft: [0, 1, 0], topRight: [1, 1, 0], bottomLeft: [0, 0, 1] },
  ],
  stairs: [
    BACK,
    BOTTOM,
    { image: 'side', topLeft: [0, 1, 0], topRight: [0, 1, 0.5], bottomLeft: [0, 0, 0], crop: [0, 0, 0.5, 1] },
    { image: 'side', topLeft: [0, 0.5, 0.5], topRight: [0, 0.5, 1], bottomLeft: [0, 0, 0.5], crop: [0.5, 0.5, 1, 1] },
    { image: 'side', topLeft: [1, 1, 0.5], topRight: [1, 1, 0], bottomLeft: [1, 0, 0.5], crop: [0.5, 0, 1, 1] },
    { image: 'side', topLeft: [1, 0.5, 1], topRight: [1, 0.5, 0.5], bottomLeft: [1, 0, 1], crop: [0, 0.5, 0.5, 1] },
    { image: 'top', topLeft: [0, 1, 0], topRight: [1, 1, 0], bottomLeft: [0, 1, 0.5], crop: [0, 0, 1, 0.5] },
    { image: 'side', topLeft: [0, 1, 0.5], topRight: [1, 1, 0.5], bottomLeft: [0, 0.5, 0.5], crop: [0, 0, 1, 0.5] },
    { image: 'top', topLeft: [0, 0.5, 0.5], topRight: [1, 0.5, 0.5], bottomLeft: [0, 0.5, 1], crop: [0, 0.5, 1, 1] },
    { image: 'side', topLeft: [0, 0.5, 1], topRight: [1, 0.5, 1], bottomLeft: [0, 0, 1], crop: [0, 0.5, 1, 1] },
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

/** Height of the visible surface above the floor of the cell. */
export function surfaceHeight(shape: Shape, turn: Turn, x: number, z: number): number {
  const along = climbed(turn, x, z);
  return shape === 'stairs' ? (along < 0.5 ? 0.5 : 1) : along;
}

/** Height to walk at. Stairs are walked like a ramp, which is smooth to look at. */
export const walkHeight = (turn: Turn, x: number, z: number) => climbed(turn, x, z);
