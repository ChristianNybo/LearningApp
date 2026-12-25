import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { DynamicDrawUsage, Matrix4, MeshLambertMaterial, type BufferGeometry, type InstancedMesh } from 'three';
import { animalOf, type Box } from '../blocks/models';
import { toKey } from '../state/grid';
import { herd } from '../state/herd';
import { useViewStore } from '../state/viewStore';
import type { BlockType } from '../types';
import type { Cell } from './Blocks';
import { gaitAt, hopHeight, phaseOf, stanceAt, STILL, type Stance } from './liveliness';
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
  /** Writes the part's own movement into a matrix. */
  pose: (stance: Stance, into: Matrix4) => void;
}

const step = new Matrix4();
/** Turns around a point given in blocks from the corner of the cell. Models are centred on the cell. */
function around([x, y, z]: readonly [number, number, number], turn: Matrix4, into: Matrix4) {
  into.makeTranslation(x - 0.5, y - 0.5, z - 0.5).multiply(turn).multiply(step.makeTranslation(0.5 - x, 0.5 - y, 0.5 - z));
}

const turnBy = new Matrix4();
const nodBy = new Matrix4();
function createParts(type: BlockType): Part[] {
  const { body, head, tail } = animalOf(type)!;
  const part = (boxes: Box[], pose: Part['pose']): Part => ({ geometry: createModelGeometry(boxes), pose });
  return [
    part(body, (_, into) => into.identity()),
    part(head.boxes, ({ look, nod }, into) => {
      around(head.pivot, turnBy.makeRotationY(look).multiply(nodBy.makeRotationX(nod)), into);
    }),
    ...(tail
      ? [
          part(tail.boxes, ({ wag }, into) => {
            around(tail.pivot, tail.swing === 'y' ? turnBy.makeRotationY(wag) : turnBy.makeRotationZ(wag), into);
          }),
        ]
      : []),
  ];
}

const material = new MeshLambertMaterial({ vertexColors: true });
/** Created the first time an animal is used, then kept. */
const knownParts = new Map<BlockType, Part[]>();
function partsOf(type: BlockType) {
  if (!knownParts.has(type)) knownParts.set(type, createParts(type));
  return knownParts.get(type)!;
}

const place = new Matrix4();
const own = new Matrix4();

/** All animals of one kind. They walk about, breathe, look around and wag their tails, and hop when greeted. */
export function Herd({ type, cells }: { type: BlockType; cells: Cell[] }) {
  const meshes = useRef<(InstancedMesh | null)[]>([]);
  const invalidate = useThree((state) => state.invalidate);
  const parts = partsOf(type);
  const capacity = 2 ** Math.ceil(Math.log2(Math.max(cells.length, 8)));
  const animals = useMemo(() => cells.map((cell) => ({ ...cell, key: toKey(cell), phase: phaseOf(cell) })), [cells]);

  useEffect(() => invalidate(), [animals, invalidate]);

  useFrame(() => {
    const now = performance.now();
    const { greeted } = useViewStore.getState();
    const hop = greeted?.type === type ? hopHeight(now - greeted.at) : null;
    // Also hops when the idle movement is turned off.
    if (hop !== null) invalidate();
    animals.forEach(({ key, phase, ...home }, index) => {
      const { x, y, z, turn, stride } = herd.poseOf(key, now) ?? { ...home, stride: null };
      const stance = prefersStill.matches ? STILL : stanceAt(now / 1000, phase);
      const height = hop !== null && greeted!.key === key ? hop : 0;
      const { lift, sway } = gaitAt(stride);
      place.makeRotationY((turn * Math.PI) / 2).setPosition(x + 0.5, y + height + lift + stance.breath / 2, z + 0.5);
      place.multiply(step.makeRotationZ(sway)).multiply(step.makeScale(1, stance.breath, 1));
      parts.forEach(({ pose }, i) => {
        pose(stance, own);
        meshes.current[i]?.setMatrixAt(index, own.premultiply(place));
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
