import { GRID_SIZE } from '../state/grid';

export const CAMERA_FOV = 40;
export const CAMERA_TARGET = [GRID_SIZE / 2, 1, GRID_SIZE / 2] as const;

/** Height that should fit in the Home view along with the full ground grid. */
const FRAMED_HEIGHT = 3;
const MARGIN = 0.95;
const PLATE = { width: GRID_SIZE, depth: GRID_SIZE, height: FRAMED_HEIGHT };

export interface HomeView {
  /** Horizontal angle around the grid, in radians. */
  azimuth: number;
  /** Angle down from straight above, in radians. */
  polar: number;
  distance: number;
  /** Pixels to move the picture down so the grid sits centred between the HUD bars. */
  shiftY: number;
}

/** A town square is too small to hit when it is clearly farther away than on a single plate, and smaller than this. */
const EASY_CELL_PX = 28;

/** Whether a point is too far away to build on with a finger. */
export function isTooFar(distance: number, plateDistance: number, height: number) {
  const cell = height / (2 * Math.tan((CAMERA_FOV * Math.PI) / 360) * distance);
  return distance > plateDistance * 1.35 && cell < EASY_CELL_PX;
}

/**
 * Finds the closest camera distance that shows the whole grid, or a town of another size, in the part of the
 * viewport that the HUD leaves free.
 */
export function computeHomeView(width: number, height: number, hudTop: number, hudBottom: number, size = PLATE): HomeView {
  const freeHeight = Math.max(height - hudTop - hudBottom, height * 0.3);
  const isPortrait = width < freeHeight;
  // Portrait looks more squarely at the grid, so the cells get as much width as possible.
  const azimuth = isPortrait ? 0.2 : 0.5;
  const polar = isPortrait ? 0.75 : 0.95;

  const tanFull = Math.tan((CAMERA_FOV * Math.PI) / 360);
  const tanX = tanFull * (width / height) * MARGIN;
  const tanY = tanFull * (freeHeight / height) * MARGIN;

  const [sinA, cosA, sinP, cosP] = [Math.sin(azimuth), Math.cos(azimuth), Math.sin(polar), Math.cos(polar)];
  const corners: { right: number; up: number; toward: number }[] = [];
  for (const dx of [-size.width / 2, size.width / 2]) {
    for (const y of [0, size.height]) {
      for (const dz of [-size.depth / 2, size.depth / 2]) {
        const dy = y - CAMERA_TARGET[1];
        const forward = dx * sinA + dz * cosA;
        corners.push({
          right: Math.abs(dx * cosA - dz * sinA),
          up: dy * sinP - forward * cosP,
          toward: forward * sinP + dy * cosP,
        });
      }
    }
  }

  /** Projected extents of the grid at a given camera distance, as tangents of the view angle. */
  const project = (distance: number) => {
    const ups = corners.map((c) => c.up / (distance - c.toward));
    return {
      right: Math.max(...corners.map((c) => c.right / (distance - c.toward))),
      top: Math.max(...ups),
      bottom: Math.min(...ups),
    };
  };

  let tooClose = Math.max(...corners.map((c) => c.toward)) + 0.1;
  let distance = 1200;
  for (let i = 0; i < 40; i++) {
    const middle = (tooClose + distance) / 2;
    const { right, top, bottom } = project(middle);
    if (right <= tanX && (top - bottom) / 2 <= tanY) distance = middle;
    else tooClose = middle;
  }

  const { top, bottom } = project(distance);
  const contentCentre = ((top + bottom) / 2 / tanFull) * (height / 2);
  return { azimuth, polar, distance, shiftY: contentCentre + (hudTop - hudBottom) / 2 };
}
