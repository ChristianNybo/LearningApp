import { fromKey, GRID_SIZE, GROUND_Y, toKey } from '../state/grid';
import type { BlockMap, BlockType } from '../types';
import { traitsOf } from './catalog';
import { drawShape } from './drawShape';
import { FACE_SIZE, paintFace, paintRoad } from './faces';
import { drawModel } from './drawModel';
import { modelOf, turnBox } from './models';
import { linksOf, roadLinks } from './links';
import { turnOf, typeOf } from './placed';

const WIDTH = 320;
const HEIGHT = 240;
const PADDING = 14;
/** Half a tile's width and height, and a block's height, at scale 1. */
const [TILE_X, TILE_Y, BLOCK_Y] = [10, 5.5, 12];

type Point = [x: number, y: number];
const project = (x: number, y: number, z: number): Point => [(x - z) * TILE_X, (x + z) * TILE_Y - y * BLOCK_Y];

const faces = new Map<string, HTMLCanvasElement>();
function face(type: BlockType, side: 'side' | 'top', links?: number) {
  const key = `${type}-${side}-${links}`;
  if (!faces.has(key)) faces.set(key, links === undefined ? paintFace(type, side) : paintRoad(links));
  return faces.get(key)!;
}

/** Remembers pictures per block map. Block maps are never changed in place, only replaced. */
const pictures = new WeakMap<BlockMap, string>();

/** Draws a small picture of a build, so children can recognise it without reading. */
export function buildPicture(blocks: BlockMap): string {
  const known = pictures.get(blocks);
  if (known) return known;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9bdcff';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Zoom in on the build. An empty world shows the whole grid.
  const cells = Object.keys(blocks).map((key) => ({ ...fromKey(key), type: typeOf(blocks[key]!), turn: turnOf(blocks[key]!) }));
  const corners = (cells.length ? cells : [{ x: 0, y: -1, z: 0 }, { x: GRID_SIZE - 1, y: -1, z: GRID_SIZE - 1 }]).flatMap(
    ({ x, y, z }) => [project(x, y + 1, z), project(x + 1, y, z + 1), project(x + 1, y, z), project(x, y, z + 1)],
  );
  if (!cells.length) corners.push(project(GRID_SIZE, 0, 0), project(0, 0, GRID_SIZE));
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((WIDTH - 2 * PADDING) / (maxX - minX), (HEIGHT - 2 * PADDING) / (maxY - minY), 3.2);
  const at = (x: number, y: number, z: number): Point => {
    const [px, py] = project(x, y, z);
    return [WIDTH / 2 + (px - (minX + maxX) / 2) * scale, HEIGHT / 2 + (py - (minY + maxY) / 2) * scale];
  };

  ctx.fillStyle = '#86d865';
  ctx.beginPath();
  for (const [x, z] of [[0, 0], [GRID_SIZE, 0], [GRID_SIZE, GRID_SIZE], [0, GRID_SIZE]] as const) ctx.lineTo(...at(x, 0, z));
  ctx.fill();

  const drawFace = (image: HTMLCanvasElement, origin: Point, right: Point, down: Point, shade: number) => {
    const S = FACE_SIZE;
    ctx.setTransform(
      (right[0] - origin[0]) / S,
      (right[1] - origin[1]) / S,
      (down[0] - origin[0]) / S,
      (down[1] - origin[1]) / S,
      ...origin,
    );
    ctx.drawImage(image, 0, 0);
    ctx.fillStyle = `rgba(0,0,0,${shade})`;
    ctx.fillRect(0, 0, S, S);
  };
  const hides = (x: number, y: number, z: number) => {
    const block = blocks[toKey({ x, y, z })];
    if (block === undefined) return false;
    const { isSeeThrough, shape, model } = traitsOf(typeOf(block));
    return !isSeeThrough && !shape && !model;
  };

  for (const { x, z, type } of cells.filter(({ y }) => y === GROUND_Y)) {
    const image = face(type, 'top', type === 'road' ? roadLinks(blocks, x, z) : undefined);
    drawFace(image, at(x, 0, z), at(x + 1, 0, z), at(x, 0, z + 1), 0);
  }

  // Farthest first, so nearer blocks cover the ones behind them.
  const standing = cells.filter(({ y }) => y !== GROUND_Y);
  standing.sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z));
  for (const { x, y, z, type, turn } of standing) {
    if (traitsOf(type).isPlant) {
      // Upright picture across the middle of the cell.
      const [px, py] = at(x + 0.5, y, z + 0.5);
      const size = BLOCK_Y * scale;
      drawFace(face(type, 'side'), [px - size / 2, py - size], [px + size / 2, py - size], [px - size / 2, py], 0);
      continue;
    }
    const model = modelOf(type, linksOf(blocks, type, { x, y, z }));
    if (model) {
      ctx.resetTransform();
      const boxes = model.map((box) => turnBox(box, turn));
      drawModel(ctx, boxes, ([dx, dy, dz]) => at(x + dx, y + dy, z + dz));
      continue;
    }
    const { shape } = traitsOf(type);
    if (shape) {
      ctx.resetTransform();
      drawShape(ctx, type, shape, turn, ([dx, dy, dz]) => at(x + dx, y + dy, z + dz));
      continue;
    }
    if (!hides(x, y + 1, z)) drawFace(face(type, 'top'), at(x, y + 1, z), at(x + 1, y + 1, z), at(x, y + 1, z + 1), 0);
    if (!hides(x, y, z + 1)) {
      drawFace(face(type, 'side'), at(x, y + 1, z + 1), at(x + 1, y + 1, z + 1), at(x, y, z + 1), 0.06);
    }
    if (!hides(x + 1, y, z)) {
      drawFace(face(type, 'side'), at(x + 1, y + 1, z + 1), at(x + 1, y + 1, z), at(x + 1, y, z + 1), 0.2);
    }
  }

  const url = canvas.toDataURL();
  pictures.set(blocks, url);
  return url;
}
