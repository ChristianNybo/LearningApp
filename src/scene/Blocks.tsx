import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  CanvasTexture,
  DoubleSide,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { traitsOf } from '../blocks/catalog';
import { paintFace, paintRoad } from '../blocks/faces';
import { linksOf } from '../blocks/links';
import { modelOf } from '../blocks/models';
import { turnOf, typeOf } from '../blocks/placed';
import { SHAPES, type Shape } from '../blocks/shapes';
import { fromKey, GROUND_Y } from '../state/grid';
import { useGameStore } from '../state/gameStore';
import { herd } from '../state/herd';
import { useWorld } from '../state/world';
import type { BlockType, Coordinates, Turn } from '../types';
import { Heartbeat, Herd } from './Herd';
import { createModelGeometry } from './modelGeometry';
import { createShapeGeometry } from './shapeGeometry';

export interface Cell extends Coordinates {
  turn: Turn;
}

const cube = new BoxGeometry(1, 1, 1);
/** Two upright pictures that cross in the middle of the cell. */
const plant = mergeGeometries([
  new PlaneGeometry(1, 1).rotateY(Math.PI / 4),
  new PlaneGeometry(1, 1).rotateY(-Math.PI / 4),
]);
const shapes = Object.fromEntries(SHAPES.map((shape) => [shape, createShapeGeometry(shape)])) as Record<Shape, BufferGeometry>;
/** Lies just above the ground, seen from the cell below it. */
const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0.512, 0);
const matrix = new Matrix4();


interface Look {
  geometry: BufferGeometry;
  material: Material | Material[];
}

function toTexture(picture: HTMLCanvasElement) {
  const map = new CanvasTexture(picture);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** What instances are drawn together: a type, with the sides that a road or fence joins. Flat ones lie on the ground. */
export interface Kind {
  type: BlockType;
  isFlat: boolean;
  links: number;
}

function createLook({ type, isFlat, links }: Kind): Look {
  if (isFlat) {
    const map = toTexture(type === 'road' ? paintRoad(links) : paintFace(type, 'top'));
    // The offset keeps it from flickering against the ground when seen from far away.
    const offset = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };
    return { geometry: flat, material: new MeshLambertMaterial({ map, ...offset }) };
  }
  const model = modelOf(type, links);
  if (model) return { geometry: createModelGeometry(model), material: new MeshLambertMaterial({ vertexColors: true }) };
  const { isPlant, isSeeThrough, isGlowing, shape } = traitsOf(type);
  const texture = (face: 'side' | 'top') => toTexture(paintFace(type, face));
  if (isPlant) {
    return { geometry: plant, material: new MeshBasicMaterial({ map: texture('side'), alphaTest: 0.5, side: DoubleSide }) };
  }
  const solid = (face: 'side' | 'top'): Material => {
    const options = { map: texture(face), transparent: isSeeThrough, depthWrite: !isSeeThrough };
    return isGlowing ? new MeshBasicMaterial(options) : new MeshLambertMaterial(options);
  };
  const side = solid('side');
  const top = solid('top');
  if (shape) return { geometry: shapes[shape], material: [side, top] };
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z.
  return { geometry: cube, material: [side, side, top, top, side, side] };
}

/** Created the first time a block type is used, then kept. */
const looks = new Map<string, Look>();
const nameOf = ({ type, isFlat, links }: Kind) => `${type}/${isFlat}/${links}`;
function lookOf(kind: Kind, opacity = 1): Look {
  const name = opacity === 1 ? nameOf(kind) : `${nameOf(kind)}/${opacity}`;
  if (!looks.has(name)) looks.set(name, opacity === 1 ? createLook(kind) : fade(lookOf(kind), opacity));
  return looks.get(name)!;
}

/** A see-through copy. */
function fade({ geometry, material }: Look, opacity: number): Look {
  const copy = (solid: Material) => {
    const faded = solid.clone();
    Object.assign(faded, { transparent: true, opacity, alphaTest: 0 });
    return faded;
  };
  return { geometry, material: Array.isArray(material) ? material.map(copy) : copy(material) };
}

/** Missing blocks are a little smaller, so that they never flicker against real ones. */
const GHOST_SCALE = new Vector3(0.92, 0.92, 0.92);

export function BlockInstances({ kind, cells, opacity }: { kind: Kind; cells: Cell[]; opacity?: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const { geometry, material } = lookOf(kind, opacity);
  // Grow in powers of two, so the GPU buffer is rarely reallocated.
  const capacity = 2 ** Math.ceil(Math.log2(Math.max(cells.length, 32)));

  useLayoutEffect(() => {
    if (!mesh.current) return;
    cells.forEach(({ x, y, z, turn }, index) => {
      matrix.makeRotationY((turn * Math.PI) / 2).setPosition(x + 0.5, y + 0.5, z + 0.5);
      if (opacity !== undefined) matrix.scale(GHOST_SCALE);
      mesh.current!.setMatrixAt(index, matrix);
    });
    mesh.current.count = cells.length;
    mesh.current.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [cells, capacity, invalidate, opacity]);

  return (
    <instancedMesh
      key={capacity}
      ref={mesh}
      args={[geometry, material, capacity]}
      frustumCulled={false}
      // Clearest first, so that later layers do not hide what can be placed now.
      renderOrder={opacity === undefined ? 0 : 2 - opacity}
      dispose={null}
    />
  );
}

export function Blocks() {
  const world = useWorld();
  const { blocks } = world;
  const context = useGameStore((state) => state.currentBuildId);
  const isTown = useGameStore((state) => state.isTown);
  useLayoutEffect(() => herd.sync(blocks, `${context}/${isTown}`, performance.now(), (cell) => world.isOnPlate(cell) && world.modelAt(cell) === null), [blocks, context, isTown, world]);
  const groups = useMemo(() => {
    const found = new Map<string, { kind: Kind; cells: Cell[] }>();
    for (const [key, block] of Object.entries(blocks)) {
      const cell = fromKey(key);
      const type = typeOf(block);
      const isFlat = cell.y === GROUND_Y;
      const kind = { type, isFlat, links: linksOf(blocks, type, cell) };
      const name = nameOf(kind);
      if (!found.has(name)) found.set(name, { kind, cells: [] });
      found.get(name)!.cells.push({ ...cell, turn: turnOf(block) });
    }
    return found;
  }, [blocks]);

  const isAnimal = ({ kind }: { kind: Kind }) => traitsOf(kind.type).isAnimal && !kind.isFlat;
  return (
    <>
      {[...groups].map(([name, group]) =>
        isAnimal(group) ? (
          <Herd key={name} type={group.kind.type} cells={group.cells} />
        ) : (
          <BlockInstances key={name} {...group} />
        ),
      )}
      {[...groups.values()].some(isAnimal) && <Heartbeat />}
    </>
  );
}
