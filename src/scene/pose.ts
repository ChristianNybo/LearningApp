import { Quaternion, Vector3, type PerspectiveCamera } from 'three';

/** Everything that differs between the overview and walking cameras. */
export interface Pose {
  position: Vector3;
  quaternion: Quaternion;
  fov: number;
  /** Pixels the picture is moved down, to centre it between the HUD bars. */
  shiftY: number;
}

export interface PoseFlight {
  start: number;
  from: Pose;
  to: Pose;
}

const DURATION_MS = 700;

export function setLens(camera: PerspectiveCamera, width: number, height: number, fov: number, shiftY: number) {
  camera.fov = fov;
  camera.setViewOffset(width, height, 0, -shiftY, width, height);
}

export const readPose = (camera: PerspectiveCamera): Pose => ({
  position: camera.position.clone(),
  quaternion: camera.quaternion.clone(),
  fov: camera.fov,
  shiftY: -(camera.view?.offsetY ?? 0),
});

/** Moves the camera along the flight. Returns true once it has arrived. */
export function fly(camera: PerspectiveCamera, width: number, height: number, { start, from, to }: PoseFlight): boolean {
  const t = Math.min((performance.now() - start) / DURATION_MS, 1);
  const eased = t < 1 ? t * t * (3 - 2 * t) : 1;
  const mix = (a: number, b: number) => (t < 1 ? a + (b - a) * eased : b);
  camera.position.lerpVectors(from.position, to.position, eased);
  camera.quaternion.slerpQuaternions(from.quaternion, to.quaternion, eased);
  setLens(camera, width, height, mix(from.fov, to.fov), mix(from.shiftY, to.shiftY));
  return t === 1;
}
