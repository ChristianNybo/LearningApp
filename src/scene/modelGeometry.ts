import { BoxGeometry, Color, Float32BufferAttribute, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Box } from '../blocks/models';

/** One geometry for a whole figure, with the colours stored in it. Centred on its first cell, like a cube. */
export function createModelGeometry(boxes: Box[]): BufferGeometry {
  return mergeGeometries(
    boxes.map(([x0, y0, z0, x1, y1, z1, name]) => {
      const geometry = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
      geometry.translate((x0 + x1) / 2 - 0.5, (y0 + y1) / 2 - 0.5, (z0 + z1) / 2 - 0.5);
      const { r, g, b } = new Color(name);
      const count = geometry.getAttribute('position').count;
      const colors = Array.from({ length: count }, () => [r, g, b]).flat();
      geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
      return geometry;
    }),
  );
}
