import { expect, test } from 'vitest';
import type { BlockMap } from '../types';
import { eyeHeight, moveWalker, settle, type Walker } from './walker';

const start: Walker = { x: 8.5, z: 10.5, floor: 0 };
/** Walks straight ahead (towards -z) in small steps, as frames do. */
function walkAhead(blocks: BlockMap, distance: number, from = start, yaw = 0) {
  let walker = from;
  for (let i = 0; i < distance * 20; i++) walker = moveWalker(blocks, walker, yaw, 0, 0.05);
  return walker;
}

test('walks the way the child faces', () => {
  expect(moveWalker({}, start, 0, 0, 1)).toMatchObject({ x: 8.5, z: 9.5 });
  const west = moveWalker({}, start, Math.PI / 2, 0, 1);
  expect(west.x).toBeCloseTo(7.5);
  expect(west.z).toBeCloseTo(10.5);
  expect(moveWalker({}, start, 0, 1, 0)).toMatchObject({ x: 9.5, z: 10.5 });
});

test('stops at a wall, but slides along it', () => {
  const wall: BlockMap = { '8,0,8': 'brick', '8,1,8': 'brick', '9,0,8': 'brick', '9,1,8': 'brick' };
  const stopped = walkAhead(wall, 4);
  expect(stopped.z).toBeGreaterThanOrEqual(9.25);
  expect(stopped.floor).toBe(0);
  expect(moveWalker(wall, stopped, 0, 0.1, 0.1).x).toBeCloseTo(8.6);
});

test('steps up a single block and down on the other side', () => {
  const step: BlockMap = { '8,0,8': 'wood' };
  expect(walkAhead(step, 2).floor).toBe(1);
  expect(walkAhead(step, 4).floor).toBe(0);
});

test('walks through a door in a two-block wall, with the head down', () => {
  const house: BlockMap = { '7,0,8': 'brick', '7,1,8': 'brick', '8,0,8': 'door', '8,1,8': 'brick', '9,0,8': 'brick', '9,1,8': 'brick' };
  expect(eyeHeight(house, start)).toBe(1.5);
  const inside = walkAhead(house, 2);
  expect(inside).toMatchObject({ floor: 0 });
  expect(eyeHeight(house, inside)).toBe(0.8);
  expect(walkAhead(house, 4).z).toBeCloseTo(6.5);
});

test.each([
  [8.05, 0],
  [8.95, 0],
  [8.3, 0.12],
  [8.7, -0.12],
])('is guided through a door when starting at x=%f and facing %f', (x, yaw) => {
  const house: BlockMap = { '8,0,8': 'door', '8,1,8': 'brick' };
  for (const wall of [5, 6, 7, 9, 10, 11]) house[`${wall},0,8`] = house[`${wall},1,8`] = 'brick';
  expect(walkAhead(house, 6, { x, z: 10.5, floor: 0 }, yaw).z).toBeLessThan(7);
});

test('standing beside a tall wall does not lower the head', () => {
  const wall: BlockMap = { '8,0,9': 'brick', '8,1,9': 'brick', '8,2,9': 'brick' };
  expect(eyeHeight(wall, start)).toBe(1.5);
});

test('a block placed on the child lifts them, and removing it lets them down', () => {
  const up = settle({ '8,0,10': 'grass', '8,1,10': 'grass' }, start);
  expect(up.floor).toBe(2);
  expect(settle({}, up).floor).toBe(0);
});

test('cannot leave the surroundings of the grid', () => {
  expect(walkAhead({}, 30).z).toBe(-4);
});

test.each(['woodstairs', 'roofslope'] as const)('walks smoothly up and down a flight of %s', (type) => {
  const flight: BlockMap = { '8,0,9': type, '8,1,8': type, '8,2,7': type, '8,0,8': 'wood', '8,0,7': 'wood', '8,1,7': 'wood' };
  let walker = start;
  let [highest, biggestStep] = [0, 0];
  for (let i = 0; i < 90; i++) {
    const next = moveWalker(flight, walker, 0, 0, 0.05);
    if (next.floor > walker.floor) biggestStep = Math.max(biggestStep, next.floor - walker.floor);
    expect(eyeHeight(flight, next)).toBe(1.5);
    walker = next;
    highest = Math.max(highest, walker.floor);
  }
  expect(highest).toBeCloseTo(3);
  expect(biggestStep).toBeLessThan(0.35);
  expect(walker.floor).toBe(0);
  const back = walkAhead(flight, 2, { x: 8.5, z: 7.1, floor: 3 }, Math.PI);
  expect(back.floor).toBeLessThan(1.5);
});

test('stairs turned sideways are climbed sideways', () => {
  const west: BlockMap = { '8,0,10': 'woodstairs:1' };
  expect(settle(west, { x: 8.9, z: 10.5, floor: 0 }).floor).toBeCloseTo(0.1);
  expect(settle(west, { x: 8.3, z: 10.5, floor: 0 }).floor).toBeCloseTo(0.7);
});

test('a ceiling over the stairs lowers the head and then stops the child', () => {
  const low: BlockMap = { '8,0,9': 'woodstairs', '8,2,9': 'brick' };
  const halfway = settle(low, { x: 8.5, z: 9.5, floor: 0 });
  expect(eyeHeight(low, halfway)).toBeCloseTo(1.3);
  expect(walkAhead({ '8,0,9': 'woodstairs', '8,1,9': 'brick', '8,2,9': 'brick' }, 2).z).toBeGreaterThan(9);
});

test.each(['woodfence', 'whitefence', 'hedge', 'bars', 'gate', 'bardoor'] as const)('the child walks through %s, also two on top of each other', (fence) => {
  const blocks: BlockMap = {};
  for (let x = 0; x < 16; x++) blocks[`${x},0,5`] = blocks[`${x},1,5`] = fence;
  let walker: Walker = { x: 8.5, z: 8.5, floor: 0 };
  let lowest = Infinity;
  for (let i = 0; i < 60; i++) {
    walker = moveWalker(blocks, walker, 0, 0, 0.1);
    lowest = Math.min(lowest, eyeHeight(blocks, walker));
  }
  expect(walker.z).toBeLessThan(4);
  expect(walker.floor).toBe(0);
  expect(lowest).toBe(1.5);
});

test('walls beside a fence still stop the child', () => {
  const blocks: BlockMap = {};
  for (let x = 0; x < 16; x++) for (const y of [0, 1]) blocks[`${x},${y},5`] = 'brick';
  for (let x = 0; x < 16; x++) blocks[`${x},0,6`] = 'woodfence';
  let walker: Walker = { x: 8.5, z: 8.5, floor: 0 };
  for (let i = 0; i < 60; i++) walker = moveWalker(blocks, walker, 0, 0, 0.1);
  expect(walker.z).toBeGreaterThan(6);
});
