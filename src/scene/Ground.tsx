import { useLayoutEffect, useMemo } from 'react';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { GRID_SIZE } from '../state/grid';
import { useWorld } from '../state/world';

const CELL = 64;

function paintGrid() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRID_SIZE * CELL;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let z = 0; z < GRID_SIZE; z++) {
      ctx.fillStyle = (x + z) % 2 ? '#86d865' : '#7bcf5a';
      ctx.fillRect(x * CELL, z * CELL, CELL, CELL);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Middle of a one-cell strip just outside the plate. */
const center = (step: number) => GRID_SIZE / 2 + step * (GRID_SIZE / 2 + 0.5);

export function Ground() {
  const { minX, minZ, maxX, maxZ, neighbours } = useWorld();
  const [width, depth] = [maxX - minX, maxZ - minZ];
  const grid = useMemo(paintGrid, []);
  useLayoutEffect(() => {
    grid.repeat.set(width / GRID_SIZE, depth / GRID_SIZE);
  }, [depth, grid, width]);
  return (
    <>
      <group position={[(minX + maxX) / 2, 0, (minZ + maxZ) / 2]}>
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[width, depth]} />
          <meshLambertMaterial map={grid} />
        </mesh>
        {/* Earth-coloured edge that shows where the building area ends. */}
        <mesh position-y={-0.3}>
          <boxGeometry args={[width + 0.5, 0.5, depth + 0.5]} />
          <meshLambertMaterial color="#b98149" />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={-0.4}>
          <circleGeometry args={[300 * (Math.max(width, depth) / GRID_SIZE), 48]} />
          <meshLambertMaterial color="#a5dd8c" />
        </mesh>
      </group>
      {/* The nearest strip of each neighbouring plate. What stands on it is drawn with the blocks. */}
      {neighbours.map(({ dx, dz }) => (
        <mesh key={`${dx},${dz}`} position={[center(dx), -0.27, center(dz)]}>
          <boxGeometry args={[dx ? 1 : GRID_SIZE, 0.5, dz ? 1 : GRID_SIZE]} />
          <meshLambertMaterial color="#b9dfa3" />
        </mesh>
      ))}
    </>
  );
}
