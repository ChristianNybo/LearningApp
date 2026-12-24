import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  CanvasTexture,
  Matrix4,
  MeshLambertMaterial,
  SRGBColorSpace,
  type InstancedMesh,
} from 'three';
import { paintFace } from '../blocks/faces';
import { fromKey } from '../state/grid';
import { useGameStore } from '../state/gameStore';
import { BLOCK_TYPES, type BlockType, type Coordinates } from '../types';

const geometry = new BoxGeometry(1, 1, 1);
const matrix = new Matrix4();

function createMaterials(type: BlockType) {
  const [side, top] = (['side', 'top'] as const).map((face) => {
    const map = new CanvasTexture(paintFace(type, face));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    const isGlass = type === 'glass';
    return new MeshLambertMaterial({ map, transparent: isGlass, depthWrite: !isGlass });
  }) as [MeshLambertMaterial, MeshLambertMaterial];
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z.
  return [side, side, top, top, side, side];
}

function BlockInstances({ type, cells }: { type: BlockType; cells: Coordinates[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const materials = useMemo(() => createMaterials(type), [type]);
  // Grow in powers of two, so the GPU buffer is rarely reallocated.
  const capacity = 2 ** Math.ceil(Math.log2(Math.max(cells.length, 32)));

  useLayoutEffect(() => {
    if (!mesh.current) return;
    cells.forEach(({ x, y, z }, index) => {
      mesh.current!.setMatrixAt(index, matrix.makeTranslation(x + 0.5, y + 0.5, z + 0.5));
    });
    mesh.current.count = cells.length;
    mesh.current.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [cells, capacity, invalidate]);

  return (
    <instancedMesh
      key={capacity}
      ref={mesh}
      args={[geometry, materials, capacity]}
      frustumCulled={false}
      dispose={null}
    />
  );
}

export function Blocks() {
  const blocks = useGameStore((state) => state.blocks);
  const cellsByType = useMemo(() => {
    const groups: Record<BlockType, Coordinates[]> = {
      grass: [],
      wood: [],
      brick: [],
      glass: [],
      roof: [],
      door: [],
    };
    for (const [key, type] of Object.entries(blocks)) groups[type].push(fromKey(key));
    return groups;
  }, [blocks]);

  return BLOCK_TYPES.map((type) => <BlockInstances key={type} type={type} cells={cellsByType[type]} />);
}
