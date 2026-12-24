import { GRID_SIZE } from './grid';

/** Direction to walk in, seen from the camera: `ahead` is into the screen, `right` is sideways. */
export interface WalkDirection {
  right: number;
  ahead: number;
}

export const STANDING: WalkDirection = { right: 0, ahead: 0 };

/** Turns a thumb position, measured from the middle of the pad, into one of eight directions. */
export function padDirection(dx: number, dy: number, deadZone: number): WalkDirection {
  if (Math.hypot(dx, dy) < deadZone) return STANDING;
  const angle = (Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
  // Rounding away -0 and tiny fractions keeps straight directions exactly straight.
  const tidy = (n: number) => Math.round(n * 1000) / 1000 + 0;
  return { right: tidy(Math.cos(angle)), ahead: tidy(Math.sin(angle)) };
}

const clampToGrid = (n: number) => Math.min(GRID_SIZE, Math.max(0, n));

/** Moves a ground position relative to where the camera faces, without leaving the grid. */
export function walkFrom(
  { x, z }: { x: number; z: number },
  /** Camera angle around the point it looks at, in radians. */
  azimuth: number,
  { right, ahead }: WalkDirection,
): { x: number; z: number } {
  const sin = Math.sin(azimuth);
  const cos = Math.cos(azimuth);
  return {
    x: clampToGrid(x - sin * ahead + cos * right),
    z: clampToGrid(z - cos * ahead - sin * right),
  };
}
