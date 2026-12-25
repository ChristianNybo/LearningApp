import type { Point3 } from './shapes';
import type { Box } from './models';

/** True if `a` cannot cover any part of `b`, seen from the corner between +x, +y and +z. */
const isBehind = (a: Box, b: Box) => a[3] <= b[0] + 1e-6 || a[4] <= b[1] + 1e-6 || a[5] <= b[2] + 1e-6;

/** Farthest first. */
function inDrawingOrder(boxes: Box[]): Box[] {
  const left = [...boxes];
  const ordered: Box[] = [];
  while (left.length > 0) {
    const next = left.findIndex((box) => left.every((other) => other === box || isBehind(box, other) || !isBehind(other, box)));
    ordered.push(...left.splice(Math.max(0, next), 1));
  }
  return ordered;
}

/** Draws boxes in a flat picture. `at` turns a position into a point in the picture. */
export function drawModel(ctx: CanvasRenderingContext2D, boxes: Box[], at: (point: Point3) => readonly [number, number]) {
  for (const [x0, y0, z0, x1, y1, z1, color] of inDrawingOrder(boxes)) {
    const faces: [Point3[], number][] = [
      [[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], 0],
      [[[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]], 0.1],
      [[[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]], 0.24],
    ];
    for (const [corners, shade] of faces) {
      ctx.beginPath();
      for (const corner of corners) ctx.lineTo(...at(corner));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.fillStyle = `rgba(0,0,0,${shade})`;
      ctx.fill();
    }
  }
}
