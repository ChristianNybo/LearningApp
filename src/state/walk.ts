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
