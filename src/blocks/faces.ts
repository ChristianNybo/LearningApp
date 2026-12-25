import type { BlockType } from '../types';
import { traitsOf } from './catalog';
import { drawShape } from './drawShape';
import { SIDES } from './links';
import { drawModel } from './drawModel';
import { modelOf } from './models';
import type { Point3 } from './shapes';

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

const tiles =
  (color: string, edge: string): Painter =>
  (ctx) => {
    fill(ctx, edge);
    for (let row = 3; row >= 0; row--) {
      for (let x = row % 2 ? 0 : -8; x < S + 8; x += 16) {
        ctx.beginPath();
        ctx.arc(x + 8, row * 16 + 8, 8, 0, Math.PI);
        ctx.rect(x, row * 16, 16, 8);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    rim(ctx);
  };

const roofTiles = tiles('#a765d6', '#7a3fa8');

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

/** A plain toy brick with a soft highlight. */
const plastic =
  (color: string): Painter =>
  (ctx) => {
    fill(ctx, color);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(7, 7, S - 14, 7);
    ctx.fillRect(7, 7, 7, S - 14);
    rim(ctx);
  };

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? radius * 0.45 : radius;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  ctx.fill();
}

const flower: Painter = (ctx) => {
  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = '#3f9b35';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(32, S);
  ctx.lineTo(32, 28);
  ctx.moveTo(32, 54);
  ctx.lineTo(18, 42);
  ctx.moveTo(32, 50);
  ctx.lineTo(46, 38);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    disc(ctx, 32 + Math.cos(angle) * 12, 20 + Math.sin(angle) * 12, 8, '#ff5d8f');
  }
  disc(ctx, 32, 20, 8, '#ffd43b');
};

const leaves: Painter = (ctx) => {
  fill(ctx, '#3f9b35');
  speckle(ctx, '#5cbf4c', 26);
  speckle(ctx, '#2c7a27', 11, 9);
  rim(ctx);
};

const logSide: Painter = (ctx) => {
  fill(ctx, '#8a5a34');
  ctx.fillStyle = '#6d4425';
  for (const [x, y, h] of [[8, 0, 40], [20, 18, 46], [32, 0, 28], [42, 30, 34], [52, 6, 44]] as const) ctx.fillRect(x, y, 4, h);
  rim(ctx);
};

const logTop: Painter = (ctx) => {
  fill(ctx, '#8a5a34');
  for (const [radius, color] of [[26, '#e3b877'], [19, '#c9975a'], [15, '#e3b877'], [8, '#c9975a'], [4, '#e3b877']] as const) {
    disc(ctx, 32, 32, radius, color);
  }
  rim(ctx);
};

const water: Painter = (ctx) => {
  ctx.clearRect(0, 0, S, S);
  fill(ctx, 'rgba(46, 144, 230, 0.72)');
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  for (const y of [18, 44]) {
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.quadraticCurveTo(20, y - 12, 32, y);
    ctx.quadraticCurveTo(44, y + 12, 56, y);
    ctx.stroke();
  }
};

const stone: Painter = (ctx) => {
  fill(ctx, '#7e858c');
  ctx.fillStyle = '#a9b0b7';
  for (const [x, y, w, h] of [[3, 3, 34, 17], [40, 3, 21, 17], [3, 23, 18, 18], [24, 23, 37, 18], [3, 44, 28, 17], [34, 44, 27, 17]] as const) {
    ctx.fillRect(x, y, w, h);
  }
  rim(ctx);
};

const gold: Painter = (ctx) => {
  fill(ctx, '#ffc928');
  ctx.fillStyle = '#ffe585';
  ctx.beginPath();
  for (const [x, y] of [[10, 54], [40, 10], [52, 10], [22, 54]] as const) ctx.lineTo(x, y);
  ctx.fill();
  rim(ctx, '#c98a00', 6);
};

const banner: Painter = (ctx) => {
  stone(ctx);
  ctx.fillStyle = '#d6293e';
  ctx.beginPath();
  for (const [x, y] of [[14, 4], [50, 4], [50, 58], [32, 46], [14, 58]] as const) ctx.lineTo(x, y);
  ctx.fill();
  star(ctx, 32, 25, 13, '#ffd43b');
};

const bookshelf: Painter = (ctx) => {
  fill(ctx, '#8a5a34');
  const colors = ['#d9533f', '#2f8fd8', '#ffd43b', '#4caf50', '#a765d6', '#ff8c42'];
  for (const [row, y] of [6, 35].entries()) {
    for (let i = 0; i < 6; i++) {
      const height = 17 + ((i * 5 + row * 3) % 7);
      ctx.fillStyle = colors[(i + row * 2) % 6]!;
      ctx.fillRect(6 + i * 9, y + 23 - height, 8, height);
    }
  }
  rim(ctx);
};

const chocolate: Painter = (ctx) => {
  fill(ctx, '#5b3420');
  for (const x of [5, 34]) {
    for (const y of [5, 34]) {
      ctx.fillStyle = '#7a4a2e';
      ctx.fillRect(x, y, 25, 25);
      ctx.fillStyle = '#93603f';
      ctx.fillRect(x, y, 25, 5);
    }
  }
  rim(ctx);
};

const candycane: Painter = (ctx) => {
  fill(ctx, '#ffffff');
  ctx.strokeStyle = '#e8344e';
  ctx.lineWidth = 11;
  // Stripes repeat every 32 pixels, so they continue across neighbouring blocks.
  for (let x = -64; x <= 64; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, S);
    ctx.lineTo(x + S, 0);
    ctx.stroke();
  }
  rim(ctx, 'rgba(0,0,0,0.14)');
};

const cakeSide: Painter = (ctx) => {
  fill(ctx, '#f3cf8e');
  ctx.fillStyle = '#ff8fb3';
  ctx.fillRect(0, 36, S, 7);
  ctx.fillStyle = '#fff7fb';
  ctx.fillRect(0, 0, S, 13);
  for (let x = 0; x < S; x += 16) disc(ctx, x + 8, 13, 8, '#fff7fb');
  rim(ctx, 'rgba(0,0,0,0.16)');
};

const cakeTop: Painter = (ctx) => {
  fill(ctx, '#fff7fb');
  for (const [x, y] of [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]] as const) disc(ctx, x, y, 7, '#e8344e');
  rim(ctx, 'rgba(0,0,0,0.16)');
};

const sprinkles: Painter = (ctx) => {
  fill(ctx, '#ff9ec4');
  const colors = ['#ffffff', '#ffd43b', '#4fc3f7', '#81d66b', '#a765d6'];
  for (let i = 0; i < 20; i++) {
    ctx.save();
    ctx.translate(8 + ((i * 29) % 50), 8 + ((i * 17) % 50));
    ctx.rotate(i * 1.3);
    ctx.fillStyle = colors[i % 5]!;
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }
  rim(ctx, 'rgba(0,0,0,0.16)');
};

const rainbow: Painter = (ctx) => {
  ['#f0453a', '#ff9a3c', '#ffe14d', '#5fce5a', '#3f9df0', '#a05fe0'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, (i * S) / 6, S, S / 6 + 1);
  });
  rim(ctx, 'rgba(0,0,0,0.14)');
};

const starNight: Painter = (ctx) => {
  fill(ctx, '#2b3a8c');
  for (const [x, y] of [[10, 12], [54, 10], [9, 52], [55, 54]] as const) disc(ctx, x, y, 2.5, '#cdd6ff');
  star(ctx, 32, 33, 23, '#ffe14d');
};

const lamp: Painter = (ctx) => {
  fill(ctx, '#ffb52e');
  ctx.fillStyle = '#ffe07a';
  ctx.fillRect(9, 9, 46, 46);
  ctx.fillStyle = '#fffbe0';
  ctx.fillRect(18, 18, 28, 28);
  rim(ctx, '#d98600', 5);
};

const diamond: Painter = (ctx) => {
  fill(ctx, '#46cfd8');
  for (const [color, points] of [
    ['#8ff0f2', [[4, 4], [60, 4], [32, 32]]],
    ['#6be0e6', [[4, 4], [32, 32], [4, 60]]],
    ['#2fb3c0', [[60, 4], [60, 60], [32, 32]]],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.fill();
  }
  star(ctx, 20, 20, 8, '#ffffff');
  rim(ctx, '#2597a5', 4);
};

/** Asphalt with a kerb, which is left out towards other roads. Lines are only drawn where there is no crossing. */
const road =
  (links: number): Painter =>
  (ctx) => {
    fill(ctx, '#6d747c');
    speckle(ctx, '#7b828a', 12);
    const linked = SIDES.filter(({ bit }) => links & bit);
    for (const { bit, dx, dz } of SIDES) {
      ctx.save();
      ctx.translate(S / 2, S / 2);
      // Turn this side to the top of the picture.
      ctx.rotate(Math.atan2(dx, -dz));
      if (!(links & bit)) {
        ctx.fillStyle = '#d9dcdf';
        ctx.fillRect(-S / 2, -S / 2, S, 7);
      } else if (linked.length <= 2) {
        // Half dashes, which meet the other half on the next tile.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2.5, -S / 2, 5, 9);
        ctx.fillRect(-2.5, -9, 5, 11);
      }
      ctx.restore();
    }
  };

const pavement: Painter = (ctx) => {
  fill(ctx, '#a3a9ae');
  ['#cdd2d6', '#c3c9ce', '#c6cbd0', '#d2d6da'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect((i % 2) * 32 + 2, Math.floor(i / 2) * 32 + 2, 28, 28);
  });
};

const woodFloor: Painter = (ctx) => {
  fill(ctx, '#7d4a26');
  ['#b06f3c', '#a56636', '#b97743', '#aa6a39'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(i * 16 + 1, 0, 14, S);
    ctx.fillStyle = '#7d4a26';
    ctx.fillRect(i * 16, i % 2 ? 18 : 46, 16, 2);
  });
};

const checkers: Painter = (ctx) => {
  fill(ctx, '#ffffff');
  ctx.fillStyle = '#d6293e';
  for (let i = 0; i < 8; i++) ctx.fillRect(((i % 2) * 2 + (Math.floor(i / 2) % 2)) * 16, Math.floor(i / 2) * 16, 16, 16);
};

const rock: Painter = (ctx) => {
  fill(ctx, '#8b8579');
  for (const [color, points] of [
    ['#a19b8e', [[0, 0], [38, 0], [26, 24], [0, 30]]],
    ['#777165', [[38, 0], [64, 0], [64, 34], [44, 40], [26, 24]]],
    ['#958f82', [[0, 30], [26, 24], [44, 40], [30, 64], [0, 64]]],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.fill();
  }
  rim(ctx, 'rgba(0,0,0,0.12)');
};

const haySide: Painter = (ctx) => {
  fill(ctx, '#e3bd4f');
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? '#f2d477' : '#c99c33';
    ctx.fillRect((i * 29) % 54, (i * 19) % 62, 12, 2);
  }
  ctx.fillStyle = '#b5452f';
  ctx.fillRect(14, 0, 4, S);
  ctx.fillRect(46, 0, 4, S);
  rim(ctx);
};

/** Without a rim, so that larger areas look like one surface. */
const sand: Painter = (ctx) => {
  fill(ctx, '#f0d79a');
  speckle(ctx, '#e4c680', 9);
  speckle(ctx, '#f8e6b8', 5, 20);
};

const snow: Painter = (ctx) => {
  fill(ctx, '#f4f9ff');
  speckle(ctx, '#dfeaf7', 9);
};

const jungle: Painter = (ctx) => {
  ctx.clearRect(0, 0, S, S);
  for (const [tipX, tipY, color] of [
    [8, 22, '#2f8a3c'],
    [56, 22, '#2f8a3c'],
    [18, 6, '#3fa84d'],
    [46, 6, '#3fa84d'],
    [32, 2, '#58c565'],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(29, S);
    ctx.quadraticCurveTo(tipX - 8, 34, tipX, tipY);
    ctx.quadraticCurveTo(tipX + 14, 36, 35, S);
    ctx.fill();
  }
};

const ice: Painter = (ctx) => {
  ctx.clearRect(0, 0, S, S);
  fill(ctx, 'rgba(150,212,245,0.78)');
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  for (const line of [[[8, 14], [24, 26], [20, 44]], [[24, 26], [46, 20]], [[40, 56], [56, 38]]] as const) {
    ctx.beginPath();
    for (const [x, y] of line) ctx.lineTo(x, y);
    ctx.stroke();
  }
  rim(ctx, 'rgba(255,255,255,0.8)');
};

const snowSide: Painter = (ctx) => {
  fill(ctx, '#eef5fd');
  speckle(ctx, '#d5e3f3', 12, 16);
  rim(ctx, 'rgba(90,130,180,0.25)');
};

const mud: Painter = (ctx) => {
  fill(ctx, '#6b4a32');
  speckle(ctx, '#573a26', 14);
  for (const [x, y, radius] of [[18, 20, 8], [44, 38, 10], [20, 50, 6]] as const) {
    ctx.fillStyle = '#7f5b40';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  rim(ctx, 'rgba(0,0,0,0.15)');
};

const moss: Painter = (ctx) => {
  fill(ctx, '#7f8a7a');
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = i % 2 ? '#5c9a3c' : '#77b34e';
    ctx.beginPath();
    ctx.arc((i * 27 + 5) % S, (i * 41 + 9) % S, 6 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  rim(ctx, 'rgba(0,0,0,0.15)');
};

const sandstone: Painter = (ctx) => {
  fill(ctx, '#e3c283');
  for (const [y, height, color] of [[8, 6, '#d3ad69'], [24, 10, '#edd29b'], [42, 5, '#cfa662'], [54, 6, '#ecd097']] as const) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, S, height);
  }
  rim(ctx);
};

const lava: Painter = (ctx) => {
  fill(ctx, '#ff6a13');
  for (const [x, y, radius, color] of [[16, 18, 12, '#ffb52e'], [48, 44, 14, '#ffb52e'], [16, 18, 6, '#ffe66b'], [48, 44, 7, '#ffe66b']] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7a2412';
  for (const [x, y, w, h] of [[36, 6, 18, 9], [4, 40, 18, 10], [28, 27, 10, 6]] as const) ctx.fillRect(x, y, w, h);
};

const cactusSide: Painter = (ctx) => {
  fill(ctx, '#3f9b4b');
  for (let x = 4; x < S; x += 16) {
    ctx.fillStyle = '#2f7f3b';
    ctx.fillRect(x, 0, 5, S);
    ctx.fillStyle = '#f6f3d0';
    for (let y = 6 + (x % 3) * 4; y < S; y += 18) ctx.fillRect(x + 1, y, 3, 6);
  }
  rim(ctx, 'rgba(0,0,0,0.18)');
};

const cactusTop: Painter = (ctx) => {
  fill(ctx, '#58b562');
  ctx.fillStyle = '#ff6fa8';
  for (const [x, y] of [[32, 20], [44, 32], [32, 44], [20, 32]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(27, 27, 10, 10);
  rim(ctx, 'rgba(0,0,0,0.18)');
};

const mushroom: Painter = (ctx) => {
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#f5ead2';
  ctx.fillRect(26, 34, 12, 30);
  ctx.fillStyle = '#e0342f';
  ctx.beginPath();
  ctx.arc(32, 36, 22, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (const [x, y, radius] of [[32, 21, 4], [20, 30, 4], [44, 30, 4]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** Polished metal: a raised plate with a broad band of light across it. */
const metal =
  (dark: string, base: string, light: string, sparkles = 0): Painter =>
  (ctx) => {
    fill(ctx, dark);
    const shine = ctx.createLinearGradient(0, 0, S, S);
    for (const [at, color] of [[0, light], [0.3, base], [0.45, '#ffffff'], [0.55, light], [0.75, base], [1, dark]] as const) {
      shine.addColorStop(at, color);
    }
    ctx.fillStyle = shine;
    ctx.fillRect(5, 5, S - 10, S - 10);
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 9, S - 18, S - 18);
    ctx.fillStyle = '#ffffff';
    for (const [x, y, size] of ([[17, 45, 8], [46, 17, 9], [47, 47, 6]] as const).slice(0, sparkles)) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const reach = i % 2 ? size / 4 : size;
        ctx.lineTo(x + Math.cos((i * Math.PI) / 4) * reach, y + Math.sin((i * Math.PI) / 4) * reach);
      }
      ctx.fill();
    }
  };

/** Models have no pictures of their own. This is only used if one is asked for by mistake. */
const plain: Painter = (ctx) => fill(ctx, '#9aa5b1');

const both = (painter: Painter) => ({ side: painter, top: painter });

const PAINTERS: Partial<Record<BlockType, { side: Painter; top: Painter }>> = {
  grass: { side: grassSide, top: grassTop },
  wood: { side: planks, top: planks },
  brick: { side: bricks, top: bricks },
  glass: { side: glass, top: glass },
  road: both(road(1 + 4)),
  pavement: both(pavement),
  woodfloor: both(woodFloor),
  checkerfloor: both(checkers),
  ice: both(ice),
  snowblock: { side: snowSide, top: snow },
  mud: both(mud),
  moss: both(moss),
  sandstone: both(sandstone),
  lava: both(lava),
  cactus: { side: cactusSide, top: cactusTop },
  mushroom: both(mushroom),
  copper: both(metal('#8a4320', '#c8693a', '#f0a477')),
  silver: both(metal('#7d8894', '#b4bec8', '#e6edf3')),
  solidgold: both(metal('#c98a06', '#ffc21a', '#ffe888', 3)),
  rock: both(rock),
  hay: both(haySide),
  sand: both(sand),
  snow: both(snow),
  jungle: both(jungle),
  woodstairs: both(planks),
  woodstairsouter: both(planks),
  woodstairsinner: both(planks),
  stonestairs: both(stone),
  stonestairsouter: both(stone),
  stonestairsinner: both(stone),
  roofslope: { side: planks, top: roofTiles },
  roofslopeouter: { side: planks, top: roofTiles },
  roofslopeinner: { side: planks, top: roofTiles },
  redslope: { side: planks, top: tiles('#e2553f', '#a83524') },
  redslopeouter: { side: planks, top: tiles('#e2553f', '#a83524') },
  redslopeinner: { side: planks, top: tiles('#e2553f', '#a83524') },
  roof: { side: roofTiles, top: roofTiles },
  door: { side: door, top: doorTop },
  red: both(plastic('#ea3d3d')),
  yellow: both(plastic('#ffd22e')),
  blue: both(plastic('#2f7fe0')),
  pink: both(plastic('#ff7fb8')),
  flower: both(flower),
  leaves: both(leaves),
  log: { side: logSide, top: logTop },
  water: both(water),
  stone: both(stone),
  gold: both(gold),
  banner: { side: banner, top: stone },
  bookshelf: { side: bookshelf, top: planks },
  chocolate: both(chocolate),
  candycane: both(candycane),
  cake: { side: cakeSide, top: cakeTop },
  sprinkles: both(sprinkles),
  rainbow: both(rainbow),
  star: both(starNight),
  lamp: both(lamp),
  diamond: both(diamond),
};

function paint(painter: Painter): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  painter(canvas.getContext('2d')!);
  return canvas;
}

export const paintFace = (type: BlockType, face: 'side' | 'top') => paint(PAINTERS[type]?.[face] ?? plain);

/** A road tile that joins the roads on some of its sides. See `roadLinks`. */
export const paintRoad = (links: number) => paint(road(links));

const iconCache = new Map<BlockType, string>();

/** Icon for buttons: an isometric cube, or the plant itself, drawn from the same faces as the 3D block. */
export function blockIcon(type: BlockType): string {
  const cached = iconCache.get(type);
  if (cached) return cached;

  const remember = (picture: HTMLCanvasElement) => {
    const url = picture.toDataURL();
    iconCache.set(type, url);
    return url;
  };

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

  if (traitsOf(type).isPlant) {
    ctx.drawImage(side, 10, 6, 108, 108);
    return remember(canvas);
  }

  const model = modelOf(type);
  if (model) {
    const flat = ([x, y, z]: Point3) => [(x - z) * halfW, (x + z) * slope - y * height] as const;
    const corners = model.flatMap(([x0, y0, z0, x1, y1, z1]) => [flat([x0, y1, z0]), flat([x1, y0, z1]), flat([x1, y0, z0]), flat([x0, y0, z1])]);
    const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = Math.min(118 / (right - left), 118 / (bottom - top));
    drawModel(ctx, model, (point) => {
      const [x, y] = flat(point);
      return [midX + (x - (left + right) / 2) * scale, midX + (y - (top + bottom) / 2) * scale];
    });
    return remember(canvas);
  }

  const { shape } = traitsOf(type);
  if (shape) {
    drawShape(ctx, type, shape, 0, ([x, y, z]) => [midX + (x - z) * halfW, topY + (x + z) * slope + (1 - y) * height]);
    return remember(canvas);
  }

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

  if (traitsOf(type).isTile) {
    const [y, thickness] = [34, 9];
    drawFace(side, [halfW, slope], [0, thickness], [midX - halfW, y + slope], 0.35);
    drawFace(side, [halfW, -slope], [0, thickness], [midX, y + slope * 2], 0.5);
    drawFace(side, [halfW, slope], [-halfW, slope], [midX, y], 0);
    return remember(canvas);
  }

  drawFace(paintFace(type, 'top'), [halfW, slope], [-halfW, slope], [midX, topY], 0);
  drawFace(side, [halfW, slope], [0, height], [midX - halfW, topY + slope], 0.06);
  drawFace(side, [halfW, -slope], [0, height], [midX, topY + slope * 2], 0.2);

  return remember(canvas);
}
