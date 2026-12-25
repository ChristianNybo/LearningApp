import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { DynamicDrawUsage, Matrix4, MeshLambertMaterial, type BufferGeometry, type InstancedMesh } from 'three';
import { animalOf, type Box } from '../blocks/models';
import { toKey } from '../state/grid';
import { herd } from '../state/herd';
import { useViewStore } from '../state/viewStore';
import type { BlockType } from '../types';
import type { Cell } from './Blocks';
import { gaitOf, type Gait } from './gait';
import { hopHeight, phaseOf, stanceAt, STILL, type Stance } from './liveliness';
import { createModelGeometry } from './modelGeometry';

const FRAMES_PER_SECOND = 30;
const prefersStill = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Keeps the animals moving while there are any, except when nobody can see them. */
export function Heartbeat() {
  const invalidate = useThree((state) => state.invalidate);
  const camera = useThree((state) => state.camera);
  useFrame(() => {
    if (!prefersStill.matches) herd.tick(performance.now(), useViewStore.getState().isWalkMode ? camera.position : null);
  });
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden && !prefersStill.matches && !document.querySelector('dialog[open]')) invalidate();
    }, 1000 / FRAMES_PER_SECOND);
    return () => window.clearInterval(timer);
  }, [invalidate]);
  return null;
}

interface Part {
  geometry: BufferGeometry;
  /** Feet that stay flat on the ground, whatever the body does. */
  isGrounded?: boolean;
  /** Writes the part's own movement into a matrix. */
  pose: (stance: Stance, gait: Gait, into: Matrix4) => void;
}

const step = new Matrix4();
/** Turns around a point given in blocks from the corner of the cell. Models are centred on the cell. */
function around([x, y, z]: readonly [number, number, number], turn: Matrix4, into: Matrix4) {
  into.makeTranslation(x - 0.5, y - 0.5, z - 0.5).multiply(turn).multiply(step.makeTranslation(0.5 - x, 0.5 - y, 0.5 - z));
}

const turnBy = new Matrix4();
const nodBy = new Matrix4();
function createParts(type: BlockType): Part[] {
  const { body, legs, arms = [], head, tail, gait } = animalOf(type)!;
  const isWaddling = gait.kind === 'waddle';
  const part = (boxes: Box[], pose: Part['pose']): Part => ({ geometry: createModelGeometry(boxes), pose });
  const parts = [
    part(body, (_stance, _gait, into) => into.identity()),
    part(head.boxes, ({ look, nod }, _gait, into) => {
      around(head.pivot, turnBy.makeRotationY(look).multiply(nodBy.makeRotationX(nod)), into);
    }),
    ...legs.map(({ box, pivot }, i): Part => ({
      ...part([box], (_stance, { legs: poses }, into) => {
        const { angle, raise, reach } = poses[i]!;
        around(pivot, turnBy.makeRotationX(angle), into);
        into.premultiply(step.makeTranslation(0, raise, reach));
      }),
      isGrounded: isWaddling,
    })),
    ...arms.map(({ boxes, pivot }, i) =>
      part(boxes, (_stance, { arms: angles }, into) => {
        around(pivot, isWaddling ? turnBy.makeRotationZ(angles[i]!) : turnBy.makeRotationX(angles[i]!), into);
      }),
    ),
  ];
  if (tail) {
    parts.push(
      part(tail.boxes, ({ wag }, _gait, into) => {
        around(tail.pivot, tail.swing === 'y' ? turnBy.makeRotationY(wag) : turnBy.makeRotationZ(wag), into);
      }),
    );
  }
  return parts;
}

const material = new MeshLambertMaterial({ vertexColors: true });
/** Created the first time an animal is used, then kept. */
const knownParts = new Map<BlockType, Part[]>();
function partsOf(type: BlockType) {
  if (!knownParts.has(type)) knownParts.set(type, createParts(type));
  return knownParts.get(type)!;
}

const place = new Matrix4();
const carried = new Matrix4();
const own = new Matrix4();
/** How quickly an animal gets going and comes to rest. */
const PACE_MS = 130;

/** All animals of one kind. They walk about, breathe, look around and wag their tails, and hop when greeted. */
export function Herd({ type, cells }: { type: BlockType; cells: Cell[] }) {
  const meshes = useRef<(InstancedMesh | null)[]>([]);
  const invalidate = useThree((state) => state.invalidate);
  const parts = partsOf(type);
  const model = animalOf(type)!;
  /** From 0 at rest to 1 when walking, by home. */
  const paces = useRef(new Map<string, number>());
  // The middle of the figure, which is what leans to the side.
  const middle = (model.legs[0]!.pivot[0] + model.legs[1]!.pivot[0]) / 2;
  const capacity = 2 ** Math.ceil(Math.log2(Math.max(cells.length, 8)));
  const animals = useMemo(() => cells.map((cell) => ({ ...cell, key: toKey(cell), phase: phaseOf(cell) })), [cells]);

  useEffect(() => invalidate(), [animals, invalidate]);

  useFrame((_, seconds) => {
    const now = performance.now();
    const { greeted } = useViewStore.getState();
    const hop = greeted?.type === type ? hopHeight(now - greeted.at) : null;
    // Also hops when the idle movement is turned off.
    if (hop !== null) invalidate();
    animals.forEach(({ key, phase, ...home }, index) => {
      const { x, y, z, turn, stride, isTurning } = herd.poseOf(key, now) ?? { ...home, stride: null, isTurning: false };
      const goal = stride === null ? 0 : 1;
      const before = paces.current.get(key) ?? 0;
      const pace = goal + (before - goal) * Math.exp((-seconds * 1000) / PACE_MS);
      paces.current.set(key, pace);
      const gait = gaitOf(model, stride ?? 0, pace, isTurning ? 0.5 : 1);
      const stance = prefersStill.matches ? STILL : stanceAt(now / 1000, phase);
      const height = hop !== null && greeted!.key === key ? hop : 0;
      place.makeRotationY((turn * Math.PI) / 2).setPosition(x + 0.5, y + height + 0.5, z + 0.5);
      // The body leans around a point on the ground between the feet.
      carried.copy(place).multiply(step.makeTranslation(middle - 0.5, gait.lift - 0.5, 0));
      carried.multiply(step.makeRotationZ(gait.roll)).multiply(step.makeRotationY(gait.twist));
      carried.multiply(step.makeScale(1, stance.breath, 1)).multiply(step.makeTranslation(0.5 - middle, 0.5, 0));
      parts.forEach(({ pose, isGrounded }, i) => {
        pose(stance, gait, own);
        meshes.current[i]?.setMatrixAt(index, own.premultiply(isGrounded ? place : carried));
      });
    });
    for (const mesh of meshes.current) {
      if (!mesh) continue;
      mesh.count = animals.length;
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return parts.map(({ geometry }, i) => (
    <instancedMesh
      key={`${i}/${capacity}`}
      ref={(mesh) => {
        meshes.current[i] = mesh;
        mesh?.instanceMatrix.setUsage(DynamicDrawUsage);
      }}
      args={[geometry, material, capacity]}
      frustumCulled={false}
      dispose={null}
    />
  ));
}
