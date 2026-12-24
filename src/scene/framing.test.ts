import { PerspectiveCamera, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { GRID_SIZE } from '../state/grid';
import { CAMERA_FOV, CAMERA_TARGET, computeHomeView } from './framing';

test.each([
  ['small phone portrait', 360, 640, 66, 140],
  ['phone portrait', 390, 844, 66, 140],
  ['phone landscape', 844, 390, 66, 80],
  ['desktop', 1440, 900, 66, 80],
])('%s shows every grid corner between the HUD bars', (_name, width, height, top, bottom) => {
  const view = computeHomeView(width, height, top, bottom);
  const camera = new PerspectiveCamera(CAMERA_FOV, width / height, 0.5, 500);
  camera.setViewOffset(width, height, 0, -view.shiftY, width, height);
  const target = new Vector3(...CAMERA_TARGET);
  camera.position.setFromSphericalCoords(view.distance, view.polar, view.azimuth).add(target);
  camera.lookAt(target);
  camera.updateMatrixWorld();

  for (const x of [0, GRID_SIZE]) {
    for (const z of [0, GRID_SIZE]) {
      const point = new Vector3(x, 0, z).project(camera);
      const px = ((point.x + 1) / 2) * width;
      const py = ((1 - point.y) / 2) * height;
      expect(px).toBeGreaterThan(0);
      expect(px).toBeLessThan(width);
      expect(py).toBeGreaterThan(top);
      expect(py).toBeLessThan(height - bottom);
    }
  }
});
