import { expect, test } from 'vitest';
import { pickVoxel } from './pickVoxel';

const down = { x: 0, y: -1, z: 0 };

test('bare ground gives the ground cell', () => {
  expect(pickVoxel({ x: 3.5, y: 30, z: 4.5 }, down, {})).toEqual({ block: null, place: { x: 3, y: 0, z: 4 } });
});

test('the top of a block stacks upwards', () => {
  expect(pickVoxel({ x: 3.5, y: 30, z: 4.5 }, down, { '3,0,4': 'wood' })).toEqual({
    block: { x: 3, y: 0, z: 4 },
    place: { x: 3, y: 1, z: 4 },
  });
});

test('the side of a block places next to it', () => {
  expect(pickVoxel({ x: 8.5, y: 0.5, z: 40 }, { x: 0, y: 0, z: -1 }, { '8,0,5': 'wood' })).toEqual({
    block: { x: 8, y: 0, z: 5 },
    place: { x: 8, y: 0, z: 6 },
  });
});

test('faces on the edge of the world can be broken but not built on', () => {
  expect(pickVoxel({ x: 8.5, y: 0.5, z: 40 }, { x: 0, y: 0, z: -1 }, { '8,0,15': 'wood' })).toEqual({
    block: { x: 8, y: 0, z: 15 },
    place: null,
  });
  expect(pickVoxel({ x: 0.5, y: 30, z: 0.5 }, down, { '0,11,0': 'wood' })?.place).toBeNull();
});

test('diagonal rays hit the cell containing the ground point', () => {
  const from = { x: 20, y: 25, z: 38 };
  for (const [x, z] of [[0.5, 0.5], [15.5, 0.5], [7.3, 9.8], [15.5, 15.5]] as const) {
    const direction = { x: x - from.x, y: -from.y, z: z - from.z };
    expect(pickVoxel(from, direction, {})?.place).toEqual({ x: Math.floor(x), y: 0, z: Math.floor(z) });
  }
});

test('rays that miss the world return null', () => {
  expect(pickVoxel({ x: 40, y: 30, z: 40 }, down, {})).toBeNull();
  expect(pickVoxel({ x: 8, y: 5, z: 40 }, { x: 0, y: 1, z: -0.1 }, {})).toBeNull();
});

test('tapping a slope builds on top of it', () => {
  const slope = { '8,0,5': 'roofslope' } as const;
  expect(pickVoxel({ x: 8.5, y: 30, z: 5.5 }, down, slope)).toEqual({ block: { x: 8, y: 0, z: 5 }, place: { x: 8, y: 1, z: 5 } });
});

test('taps go through the empty air above a slope', () => {
  // Skims over the low side, sideways, and hits the block behind.
  const world = { '8,0,5': 'roofslope', '6,0,5': 'wood' } as const;
  const west = { x: -1, y: 0, z: 0 };
  expect(pickVoxel({ x: 40, y: 0.6, z: 5.9 }, west, world)?.block).toEqual({ x: 6, y: 0, z: 5 });
  expect(pickVoxel({ x: 40, y: 0.6, z: 5.1 }, west, world)?.block).toEqual({ x: 8, y: 0, z: 5 });
});

test('a floor tile can be removed, and built on', () => {
  expect(pickVoxel({ x: 3.5, y: 30, z: 4.5 }, down, { '3,-1,4': 'road' })).toEqual({
    block: { x: 3, y: -1, z: 4 },
    place: { x: 3, y: 0, z: 4 },
  });
});

test('the back of a large animal belongs to the animal', () => {
  expect(pickVoxel({ x: 6.2, y: 30, z: 4.2 }, down, { '5,0,5': 'elephant:0' })?.block).toEqual({ x: 5, y: 0, z: 5 });
});

test('blocks outside the plate can be found in a larger world', () => {
  const blocks = { '-10,0,20': 'pig' } as const;
  const origin = { x: -9.5, y: 30, z: 20.5 };
  expect(pickVoxel(origin, down, blocks)).toBeNull();
  expect(pickVoxel(origin, down, blocks, { minX: -16, minZ: 0, maxX: 16, maxZ: 32 })?.block).toEqual({ x: -10, y: 0, z: 20 });
});
