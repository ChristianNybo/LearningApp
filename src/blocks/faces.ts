import type { BlockType } from '../types';

/** Hotbar order. */
export const BLOCK_TYPES: readonly BlockType[] = ['grass', 'wood', 'brick', 'glass', 'roof', 'door'];

export const FACE_SIZE = 64;
const S = FACE_SIZE;

type Painter = (ctx: CanvasRenderingContext2D) => void;

function fill(ctx: CanvasRenderingContext2D, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, S, S);
}

/** Darker rim so that neighbouring blocks stay readable without shadows. */
function rim(ctx: CanvasRenderingContext2D, color = 'rgba(0,0,0,0.22)', width = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(width / 2, width / 2, S - width, S - width);
}

/** Deterministic speckles, so a block looks the same on every load. */
function speckle(ctx: CanvasRenderingContext2D, color: string, count: number, minY = 0) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = (i * 37 + 11) % (S - 6);
    const y = minY + ((i * 23 + 7) % (S - 6 - minY));
    ctx.fillRect(x, y, 5, 5);
  }
}

const grassTop: Painter = (ctx) => {
  fill(ctx, '#6fd04f');
  speckle(ctx, '#8be269', 12);
  speckle(ctx, '#58b83c', 7);
  rim(ctx);
};

const grassSide: Painter = (ctx) => {
  fill(ctx, '#a8703f');
  speckle(ctx, '#8d5a30', 14, 20);
  ctx.fillStyle = '#6fd04f';
  ctx.fillRect(0, 0, S, 16);
  for (let x = 0; x < S; x += 16) ctx.fillRect(x, 16, 8, 6);
  rim(ctx);
};

const planks: Painter = (ctx) => {
  fill(ctx, '#d99a55');
  ctx.fillStyle = '#b87838';
  for (let y = 16; y < S; y += 16) ctx.fillRect(0, y - 1, S, 3);
  // Short grain lines, to keep planks distinct from bricks.
  for (let row = 0; row < 4; row++) ctx.fillRect(row % 2 ? 10 : 30, row * 16 + 7, 22, 2);
  rim(ctx);
};

const bricks: Painter = (ctx) => {
  fill(ctx, '#f1d9c8');
  ctx.fillStyle = '#d9533f';
  for (let row = 0; row < 4; row++) {
    for (let x = row % 2 ? -16 : 0; x < S; x += 32) ctx.fillRect(x + 1, row * 16 + 1, 29, 13);
  }
  rim(ctx);
};

const glass: Painter = (ctx) => {
  ctx.clearRect(0, 0, S, S);
  fill(ctx, 'rgba(150, 222, 255, 0.4)');
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(14, 34);
  ctx.lineTo(34, 14);
  ctx.moveTo(18, 48);
  ctx.lineTo(48, 18);
  ctx.stroke();
  rim(ctx, 'rgba(80, 165, 210, 0.95)', 6);
};

const roofTiles: Painter = (ctx) => {
  fill(ctx, '#7a3fa8');
  for (let row = 3; row >= 0; row--) {
    for (let x = row % 2 ? 0 : -8; x < S + 8; x += 16) {
      ctx.beginPath();
      ctx.arc(x + 8, row * 16 + 8, 8, 0, Math.PI);
      ctx.rect(x, row * 16, 16, 8);
      ctx.fillStyle = '#a765d6';
      ctx.fill();
      ctx.strokeStyle = '#7a3fa8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  rim(ctx);
};

const door: Painter = (ctx) => {
  fill(ctx, '#f4e3c1');
  ctx.fillStyle = '#2f8fd8';
  ctx.fillRect(12, 6, 40, S - 6);
  ctx.fillStyle = '#bfe8ff';
  ctx.fillRect(20, 14, 24, 16);
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(44, 42, 4, 0, Math.PI * 2);
  ctx.fill();
  rim(ctx);
};

const doorTop: Painter = (ctx) => {
  fill(ctx, '#f4e3c1');
  rim(ctx);
};

const PAINTERS: Record<BlockType, { side: Painter; top: Painter }> = {
  grass: { side: grassSide, top: grassTop },
  wood: { side: planks, top: planks },
  brick: { side: bricks, top: bricks },
  glass: { side: glass, top: glass },
  roof: { side: roofTiles, top: roofTiles },
  door: { side: door, top: doorTop },
};

export function paintFace(type: BlockType, face: 'side' | 'top'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  PAINTERS[type][face](canvas.getContext('2d')!);
  return canvas;
}

const iconCache = new Map<BlockType, string>();

/** Isometric cube icon drawn from the same faces as the 3D block. */
export function blockIcon(type: BlockType): string {
  const cached = iconCache.get(type);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const halfW = 54;
  const slope = 28;
  const height = 62;
  const midX = size / 2;
  const topY = 5;
  const side = paintFace(type, 'side');

  const drawFace = (
    image: HTMLCanvasElement,
    [ax, ay]: [number, number],
    [bx, by]: [number, number],
    origin: [number, number],
    shade: number,
  ) => {
    ctx.setTransform(ax / S, ay / S, bx / S, by / S, origin[0], origin[1]);
    ctx.drawImage(image, 0, 0);
    ctx.fillStyle = `rgba(0,0,0,${shade})`;
    ctx.fillRect(0, 0, S, S);
  };

  drawFace(paintFace(type, 'top'), [halfW, slope], [-halfW, slope], [midX, topY], 0);
  drawFace(side, [halfW, slope], [0, height], [midX - halfW, topY + slope], 0.06);
  drawFace(side, [halfW, -slope], [0, height], [midX, topY + slope * 2], 0.2);

  const url = canvas.toDataURL();
  iconCache.set(type, url);
  return url;
}
