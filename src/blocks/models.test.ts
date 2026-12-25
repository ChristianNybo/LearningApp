import { expect, test } from 'vitest';
import { BLOCK_TYPES, type Turn } from '../types';
import { traitsOf } from './catalog';
import { fenceLinks, linksOf } from './links';
import { modelOf, turnBox } from './models';
import { cellsOf, occupantOf } from './space';

const TURNS: Turn[] = [0, 1, 2, 3];
const at = { x: 5, y: 0, z: 5 };

test('exactly the blocks marked as models have boxes', () => {
  for (const type of BLOCK_TYPES) expect([type, modelOf(type) !== null]).toEqual([type, traitsOf(type).model !== undefined]);
});

test('every figure stays inside the cells it fills, whichever way it is turned', () => {
  for (const type of BLOCK_TYPES.filter((name) => traitsOf(name).model === 'figure')) {
    for (const turn of TURNS) {
      const cells = cellsOf(type, turn, { x: 0, y: 0, z: 0 });
      const [xs, ys, zs] = [cells.map((c) => c.x), cells.map((c) => c.y), cells.map((c) => c.z)];
      for (const [x0, y0, z0, x1, y1, z1] of modelOf(type)!.map((box) => turnBox(box, turn))) {
        const name = `${type} turned ${turn}`;
        expect(Math.min(x0 - Math.min(...xs), z0 - Math.min(...zs), y0), name).toBeGreaterThanOrEqual(-1e-6);
        expect(Math.max(x1 - Math.max(...xs), z1 - Math.max(...zs), y1 - Math.max(...ys)), name).toBeLessThanOrEqual(1 + 1e-6);
      }
    }
  }
});

test('fences join fences, gates and walls, but not flowers or animals', () => {
  const blocks = { '5,0,4': 'gate', '6,0,5': 'brick', '5,0,6': 'flower', '4,0,5': 'pig:0' } as const;
  expect(fenceLinks(blocks, at)).toBe(1 + 2);
  expect(linksOf(blocks, 'pig', at)).toBe(0);
});

test('a fence reaches exactly to the sides it joins', () => {
  const reach = (links: number) => {
    const boxes = modelOf('woodfence', links)!;
    return [Math.min(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3])), Math.max(...boxes.map((b) => b[5])), Math.min(...boxes.map((b) => b[0]))]
      .map((edge, side) => Math.abs(edge - [0, 1, 1, 0][side]!) < 1e-6);
  };
  expect(reach(1)).toEqual([true, false, false, false]);
  expect(reach(2)).toEqual([false, true, false, false]);
  expect(reach(4)).toEqual([false, false, true, false]);
  expect(reach(8)).toEqual([false, false, false, true]);
});

test('every cell of a large animal leads back to where it is saved', () => {
  const blocks = { '5,0,5': 'elephant:0' } as const;
  expect(occupantOf(blocks, { x: 6, y: 1, z: 3 })).toEqual({ key: '5,0,5', block: 'elephant:0' });
  expect(occupantOf(blocks, { x: 7, y: 0, z: 5 })).toBeNull();
});
