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
  type BufferGeometry,
  type InstancedMesh,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { traitsOf } from '../blocks/catalog';
import { paintFace } from '../blocks/faces';
import { turnOf, typeOf } from '../blocks/placed';
import type { Shape } from '../blocks/shapes';
import { fromKey } from '../state/grid';
import { useGameStore } from '../state/gameStore';
import type { BlockType, Coordinates, Turn } from '../types';
import { createShapeGeometry } from './shapeGeometry';

interface Cell extends Coordinates {
  turn: Turn;
}

const cube = new BoxGeometry(1, 1, 1);
/** Two upright pictures that cross in the middle of the cell. */
const plant = mergeGeometries([
  new PlaneGeometry(1, 1).rotateY(Math.PI / 4),
  new PlaneGeometry(1, 1).rotateY(-Math.PI / 4),
]);
const shapes: Record<Shape, BufferGeometry> = {
  slope: createShapeGeometry('slope'),
  stairs: createShapeGeometry('stairs'),
};
const matrix = new Matrix4();

interface Look {
  geometry: BufferGeometry;
  material: Material | Material[];
}

function createLook(type: BlockType): Look {
  const { isPlant, isSeeThrough, isGlowing, shape } = traitsOf(type);
  const texture = (face: 'side' | 'top') => {
    const map = new CanvasTexture(paintFace(type, face));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  };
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
const looks = new Map<BlockType, Look>();
function lookOf(type: BlockType) {
  if (!looks.has(type)) looks.set(type, createLook(type));
  return looks.get(type)!;
}

function BlockInstances({ type, cells }: { type: BlockType; cells: Cell[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const { geometry, material } = lookOf(type);
  // Grow in powers of two, so the GPU buffer is rarely reallocated.
  const capacity = 2 ** Math.ceil(Math.log2(Math.max(cells.length, 32)));

  useLayoutEffect(() => {
    if (!mesh.current) return;
    cells.forEach(({ x, y, z, turn }, index) => {
      matrix.makeRotationY((turn * Math.PI) / 2).setPosition(x + 0.5, y + 0.5, z + 0.5);
      mesh.current!.setMatrixAt(index, matrix);
    });
    mesh.current.count = cells.length;
    mesh.current.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [cells, capacity, invalidate]);

  return (
    <instancedMesh
      key={capacity}
      ref={mesh}
      args={[geometry, material, capacity]}
      frustumCulled={false}
      dispose={null}
    />
  );
}

export function Blocks() {
  const blocks = useGameStore((state) => state.blocks);
  const cellsByType = useMemo(() => {
    const groups = new Map<BlockType, Cell[]>();
    for (const [key, block] of Object.entries(blocks)) {
      const type = typeOf(block);
      if (!groups.has(type)) groups.set(type, []);
      groups.get(type)!.push({ ...fromKey(key), turn: turnOf(block) });
    }
    return groups;
  }, [blocks]);

  return [...cellsByType].map(([type, cells]) => <BlockInstances key={type} type={type} cells={cells} />);
}
