import { BufferGeometry, Float32BufferAttribute } from 'three';
import { facesOf, normalOf, type Point3, type Shape } from '../blocks/shapes';

/** The triangles of a face, counterclockwise as seen from outside. */
const TRIANGLES = { topLeft: 'cdb', topRight: 'acd', bottomLeft: 'adb', bottomRight: 'acb', none: 'acdadb' };

/** Builds the 3D shape, centred like a cube. Material 0 is the side picture and 1 is the top picture. */
export function createShapeGeometry(shape: Shape): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const geometry = new BufferGeometry();

  for (const face of facesOf(shape)) {
    const { topLeft: a, topRight: b, bottomLeft: c, crop: [left, top, right, bottom] = [0, 0, 1, 1], without } = face;
    const d: Point3 = [b[0] + c[0] - a[0], b[1] + c[1] - a[1], b[2] + c[2] - a[2]];
    const corners = {
      a: { at: a, uv: [left, 1 - top] },
      b: { at: b, uv: [right, 1 - top] },
      c: { at: c, uv: [left, 1 - bottom] },
      d: { at: d, uv: [right, 1 - bottom] },
    };
    const order = TRIANGLES[without ?? 'none'];
    const normal = normalOf(face);
    const length = Math.hypot(...normal);
    geometry.addGroup(positions.length / 3, order.length, face.image === 'side' ? 0 : 1);
    for (const name of order) {
      const { at, uv } = corners[name as keyof typeof corners];
      positions.push(at[0] - 0.5, at[1] - 0.5, at[2] - 0.5);
      normals.push(...normal.map((n) => n / length));
      uvs.push(...uv);
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return geometry;
}
