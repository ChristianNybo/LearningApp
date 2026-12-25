import { Mesh, Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createShapeGeometry } from '../scene/shapeGeometry';
import type { Turn } from '../types';
import { placed, turnOf, turnTowards, typeOf } from './placed';
import { facesOf, normalOf, SHAPES, surfaceHeight, turnPoint, walkHeight } from './shapes';

const TURNS: Turn[] = [0, 1, 2, 3];

test('a turned block is read back the way it was written', () => {
  expect(placed('woodstairs')).toBe('woodstairs');
  for (const turn of TURNS) {
    expect(typeOf(placed('roofslope', turn))).toBe('roofslope');
    expect(turnOf(placed('roofslope', turn))).toBe(turn);
  }
});

test('blocks rise in the direction they are turned towards', () => {
  for (const [x, z] of [[0, -1], [-1, 0], [0, 1], [1, 0]] as const) {
    const turn = turnTowards(x + 0.2, z - 0.1);
    expect(walkHeight('slope', turn, 0.5 + x / 2, 0.5 + z / 2)).toBe(1);
    expect(walkHeight('slope', turn, 0.5 - x / 2, 0.5 - z / 2)).toBe(0);
    // What is drawn must turn the same way as what is walked on.
    const high = turnPoint([0.5, 1, 0], turn);
    expect(high[0]).toBeCloseTo(0.5 + x / 2);
    expect(high[2]).toBeCloseTo(0.5 + z / 2);
  }
});

const VOLUMES = { slope: 1 / 2, slopeouter: 1 / 3, slopeinner: 2 / 3, stairs: 3 / 4, stairsouter: 5 / 8, stairsinner: 7 / 8 };

test.each(SHAPES)('the %s is closed and faces outwards', (shape) => {
  const position = createShapeGeometry(shape).getAttribute('position');
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let volume = 0;
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);
    volume += a.dot(b.cross(c)) / 6;
  }
  expect(volume).toBeCloseTo(VOLUMES[shape]);
  const total = facesOf(shape).reduce((sum, face) => {
    const size = face.without ? 0.5 : 1;
    return sum.add(new Vector3(...normalOf(face)).multiplyScalar(size));
  }, new Vector3());
  expect(total.length()).toBeCloseTo(0);
});

test('stairs have two steps', () => {
  expect(surfaceHeight('stairs', 0, 0.5, 0.9)).toBe(0.5);
  expect(surfaceHeight('stairs', 0, 0.5, 0.1)).toBe(1);
});

test.each(SHAPES)('the %s is drawn as high as it is tapped and walked, in every direction', (shape) => {
  const down = new Vector3(0, -1, 0);
  const mesh = new Mesh(createShapeGeometry(shape));
  for (const turn of TURNS) {
    mesh.rotation.y = (turn * Math.PI) / 2;
    mesh.updateMatrixWorld();
    for (const x of [0.13, 0.38, 0.61, 0.87]) {
      for (const z of [0.09, 0.32, 0.68, 0.94]) {
        const [hit] = new Raycaster(new Vector3(x - 0.5, 5, z - 0.5), down).intersectObject(mesh);
        expect(hit!.point.y + 0.5, `${turn} ${x} ${z}`).toBeCloseTo(surfaceHeight(shape, turn, x, z));
      }
    }
  }
});
