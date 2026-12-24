import { useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { GRID_SIZE } from '../state/grid';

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
  texture.anisotropy = 8;
  return texture;
}

export function Ground() {
  const grid = useMemo(paintGrid, []);
  const center = GRID_SIZE / 2;
  return (
    <group position={[center, 0, center]}>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[GRID_SIZE, GRID_SIZE]} />
        <meshLambertMaterial map={grid} />
      </mesh>
      {/* Earth-coloured edge that shows where the building area ends. */}
      <mesh position-y={-0.26}>
        <boxGeometry args={[GRID_SIZE + 0.5, 0.5, GRID_SIZE + 0.5]} />
        <meshLambertMaterial color="#b98149" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.4}>
        <circleGeometry args={[300, 48]} />
        <meshLambertMaterial color="#a5dd8c" />
      </mesh>
    </group>
  );
}
