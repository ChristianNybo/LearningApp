import { fromKey, GRID_SIZE } from '../state/grid';
import type { BlockMap } from '../types';
import { FACE_SIZE, paintFace, paintRoad } from './faces';
import { linksOf, roadLinks } from './links';
import { modelOf, turnBox } from './models';
import { turnOf, typeOf } from './placed';

const CELL = 10;
const images = new Map<string, HTMLCanvasElement>();
/** Remembers pictures per block map. Block maps are never changed in place, only replaced. */
const maps = new WeakMap<BlockMap, string>();

/** Draws a build from straight above, so that plots next to each other look like a real map. */
export function mapPicture(blocks: BlockMap): string {
  const known = maps.get(blocks);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRID_SIZE * CELL;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let z = 0; z < GRID_SIZE; z++) {
      ctx.fillStyle = (x + z) % 2 ? '#86d865' : '#7bcf5a';
      ctx.fillRect(x * CELL, z * CELL, CELL, CELL);
    }
  }
  // Lowest first, so the highest block is what shows.
  const cells = Object.entries(blocks).map(([key, block]) => ({ ...fromKey(key), type: typeOf(block), turn: turnOf(block) }));
  for (const { x, y, z, type, turn } of cells.sort((a, b) => a.y - b.y)) {
    const model = modelOf(type, linksOf(blocks, type, { x, y, z }));
    if (model) {
      for (const box of model.map((part) => turnBox(part, turn)).sort((a, b) => a[4] - b[4])) {
        const [x0, , z0, x1, , z1, color] = box;
        ctx.fillStyle = color;
        ctx.fillRect((x + x0) * CELL, (z + z0) * CELL, (x1 - x0) * CELL, (z1 - z0) * CELL);
      }
      continue;
    }
    const links = type === 'road' ? roadLinks(blocks, x, z) : 0;
    const key = `${type}${links}`;
    if (!images.has(key)) images.set(key, type === 'road' ? paintRoad(links) : paintFace(type, 'top'));
    ctx.drawImage(images.get(key)!, 0, 0, FACE_SIZE, FACE_SIZE, x * CELL, z * CELL, CELL, CELL);
  }
  const url = canvas.toDataURL();
  maps.set(blocks, url);
  return url;
}
