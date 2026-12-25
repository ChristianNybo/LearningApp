import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createShapeGeometry } from '../scene/shapeGeometry';
import type { Turn } from '../types';
import { placed, turnOf, turnTowards, typeOf } from './placed';
import { facesOf, normalOf, surfaceHeight, turnPoint, walkHeight } from './shapes';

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
    expect(walkHeight(turn, 0.5 + x / 2, 0.5 + z / 2)).toBe(1);
    expect(walkHeight(turn, 0.5 - x / 2, 0.5 - z / 2)).toBe(0);
    // What is drawn must turn the same way as what is walked on.
    const high = turnPoint([0.5, 1, 0], turn);
    expect(high[0]).toBeCloseTo(0.5 + x / 2);
    expect(high[2]).toBeCloseTo(0.5 + z / 2);
  }
});

test.each(['slope', 'stairs'] as const)('the %s is closed and faces outwards', (shape) => {
  const position = createShapeGeometry(shape).getAttribute('position');
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let volume = 0;
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);
    volume += a.dot(b.cross(c)) / 6;
  }
  expect(volume).toBeCloseTo(shape === 'slope' ? 0.5 : 0.75);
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
