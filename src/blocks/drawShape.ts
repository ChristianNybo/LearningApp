import { FACE_SIZE, paintFace } from './faces';
import { facesOf, normalOf, type Point3, type Shape } from './shapes';
import type { BlockType, Turn } from '../types';

const images = new Map<string, HTMLCanvasElement>();
function imageOf(type: BlockType, side: 'side' | 'top') {
  const key = `${type}-${side}`;
  if (!images.has(key)) images.set(key, paintFace(type, side));
  return images.get(key)!;
}

/**
 * Draws a shaped block in a flat picture that looks towards the corner between +x and +z.
 * `at` turns a position in the cell into a point in the picture.
 */
export function drawShape(
  ctx: CanvasRenderingContext2D,
  type: BlockType,
  shape: Shape,
  turn: Turn,
  at: (point: Point3) => readonly [number, number],
) {
  const S = FACE_SIZE;
  const depth = ([x, y, z]: Point3) => x + y + z;
  const visible = facesOf(shape, turn)
    .filter((face) => depth(normalOf(face)) > 0.01)
    // Farthest first. The middle of a face is halfway between these two corners.
    .sort((a, b) => depth(a.topRight) + depth(a.bottomLeft) - depth(b.topRight) - depth(b.bottomLeft));

  for (const face of visible) {
    const [origin, right, down] = [at(face.topLeft), at(face.topRight), at(face.bottomLeft)];
    const [left, top, end, bottom] = (face.crop ?? [0, 0, 1, 1]).map((n) => n * S) as [number, number, number, number];
    const [width, height] = [end - left, bottom - top];
    ctx.save();
    ctx.setTransform(
      (right[0] - origin[0]) / width,
      (right[1] - origin[1]) / width,
      (down[0] - origin[0]) / height,
      (down[1] - origin[1]) / height,
      origin[0],
      origin[1],
    );
    ctx.beginPath();
    if (face.without !== 'topLeft') ctx.lineTo(0, 0);
    if (face.without !== 'topRight') ctx.lineTo(width, 0);
    if (face.without !== 'bottomRight') ctx.lineTo(width, height);
    if (face.without !== 'bottomLeft') ctx.lineTo(0, height);
    ctx.clip();
    ctx.drawImage(imageOf(type, face.image), left, top, width, height, 0, 0, width, height);
    const [nx, ny] = normalOf(face);
    ctx.fillStyle = `rgba(0,0,0,${ny > 0 ? 0 : nx > 0 ? 0.2 : 0.06})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
