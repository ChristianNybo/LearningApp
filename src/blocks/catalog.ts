import type { BlockType } from '../types';
import type { Shape } from './shapes';

/** Blocks every child has from the start. */
export const STARTER_BLOCKS: readonly BlockType[] = ['grass', 'wood', 'brick', 'glass', 'roof', 'door'];

/** Saved by name. The first pack of animals was called "animals", and is no longer sold. */
export const PACK_IDS = [
  ...(['colors', 'garden', 'roofs', 'floors', 'fences', 'castle', 'candy', 'magic', 'zoo', 'nature'] as const),
  ...(['smallanimals', 'farm', 'zebra', 'lion', 'crocodile', 'bear', 'giraffe', 'elephant'] as const),
  'dinosaurs',
  ...(['copper', 'silver', 'solidgold'] as const),
] as const;
export type PackId = (typeof PACK_IDS)[number];

/** Parts of the shop. Animals and metals also share one tab each, however many of them a child buys. */
export const SHELVES = ['blocks', 'animals', 'metals'] as const;
export type Shelf = (typeof SHELVES)[number];

export interface Pack {
  id: PackId;
  shelf: Shelf;
  /** Paid once from the shared block pool. One question round earns 8. */
  price: number;
  /** Large animals and metals are sold one by one. */
  blocks: readonly BlockType[];
}

/** Shop order: cheapest first on each shelf, so the first goal is close. */
export const PACKS: readonly Pack[] = [
  { id: 'colors', shelf: 'blocks', price: 8, blocks: ['red', 'yellow', 'blue', 'pink'] },
  { id: 'garden', shelf: 'blocks', price: 16, blocks: ['flower', 'leaves', 'log', 'water'] },
  {
    id: 'roofs',
    shelf: 'blocks',
    price: 16,
    blocks: [
      ...(['woodstairs', 'woodstairsouter', 'woodstairsinner', 'stonestairs'] as const),
      ...(['stonestairsouter', 'stonestairsinner', 'roofslope', 'roofslopeouter'] as const),
      ...(['roofslopeinner', 'redslope', 'redslopeouter', 'redslopeinner'] as const),
    ],
  },
  { id: 'floors', shelf: 'blocks', price: 16, blocks: ['road', 'pavement', 'woodfloor', 'checkerfloor'] },
  { id: 'fences', shelf: 'blocks', price: 16, blocks: ['woodfence', 'whitefence', 'hedge', 'gate'] },
  { id: 'castle', shelf: 'blocks', price: 24, blocks: ['stone', 'gold', 'banner', 'bookshelf'] },
  { id: 'candy', shelf: 'blocks', price: 24, blocks: ['chocolate', 'candycane', 'cake', 'sprinkles'] },
  { id: 'magic', shelf: 'blocks', price: 32, blocks: ['rainbow', 'star', 'lamp', 'diamond'] },
  { id: 'zoo', shelf: 'blocks', price: 32, blocks: ['bars', 'bardoor', 'rock', 'hay', 'sand', 'snow', 'jungle', 'pawsign'] },
  { id: 'nature', shelf: 'blocks', price: 40, blocks: ['ice', 'snowblock', 'mud', 'moss', 'sandstone', 'lava', 'cactus', 'mushroom'] },
  { id: 'smallanimals', shelf: 'animals', price: 40, blocks: ['rabbit', 'cat', 'monkey', 'penguin'] },
  { id: 'farm', shelf: 'animals', price: 40, blocks: ['chicken', 'pig', 'sheep', 'cow'] },
  { id: 'zebra', shelf: 'animals', price: 32, blocks: ['zebra'] },
  { id: 'lion', shelf: 'animals', price: 32, blocks: ['lion'] },
  { id: 'crocodile', shelf: 'animals', price: 40, blocks: ['crocodile'] },
  { id: 'bear', shelf: 'animals', price: 40, blocks: ['bear'] },
  { id: 'giraffe', shelf: 'animals', price: 40, blocks: ['giraffe'] },
  { id: 'elephant', shelf: 'animals', price: 48, blocks: ['elephant'] },
  { id: 'dinosaurs', shelf: 'animals', price: 64, blocks: ['trex', 'triceratops', 'stegosaurus', 'longneck'] },
  { id: 'copper', shelf: 'metals', price: 40, blocks: ['copper'] },
  { id: 'silver', shelf: 'metals', price: 56, blocks: ['silver'] },
  { id: 'solidgold', shelf: 'metals', price: 80, blocks: ['solidgold'] },
];

/** Blocks that share a tab. */
interface BlockGroup {
  id: PackId | 'starter' | Exclude<Shelf, 'blocks'>;
  /** The block shown on the tab. */
  icon: BlockType;
  blocks: readonly BlockType[];
}

/** What a child can build with, tab by tab. Unlimited blocks also means every pack. */
export function blockGroups(ownedPacks: readonly PackId[], creativeMode: boolean): BlockGroup[] {
  const groups: BlockGroup[] = [{ id: 'starter', icon: 'brick', blocks: STARTER_BLOCKS }];
  for (const { id, shelf, blocks } of PACKS) {
    if (!creativeMode && !ownedPacks.includes(id)) continue;
    // Dinosaurs are a pack of their own, among many other animals.
    const tab = shelf === 'blocks' || id === 'dinosaurs' ? id : shelf;
    const group = groups.find((item) => item.id === tab);
    if (group) group.blocks = [...group.blocks, ...blocks];
    else groups.push({ id: tab, icon: blocks[0]!, blocks });
  }
  return groups;
}

export const availableBlocks = (ownedPacks: readonly PackId[], creativeMode: boolean): BlockType[] =>
  blockGroups(ownedPacks, creativeMode).flatMap(({ blocks }) => blocks);

interface Traits {
  /** Built from small boxes. Fences join up by themselves, and figures can be turned. */
  model?: 'fence' | 'figure';
  /** Animals never stand on each other. */
  isAnimal?: boolean;
  /** Cells filled by a large figure: width, height and length. */
  size?: readonly [number, number, number];
  /** Stairs and slopes, which can be turned. */
  shape?: Shape;
  /** Covers the ground without any height. */
  isTile?: boolean;
  /** Plants are two crossed pictures instead of a cube. */
  isPlant?: boolean;
  /** Blocks behind it can be seen. */
  isSeeThrough?: boolean;
  /** Can be walked through in walking mode. */
  isPassable?: boolean;
  /** Stays bright on every side. */
  isGlowing?: boolean;
}

const TRAITS: Partial<Record<BlockType, Traits>> = {
  glass: { isSeeThrough: true },
  door: { isPassable: true },
  flower: { isPlant: true, isSeeThrough: true, isPassable: true },
  water: { isSeeThrough: true, isPassable: true },
  star: { isGlowing: true },
  lamp: { isGlowing: true },
  road: { isTile: true },
  pavement: { isTile: true },
  woodfloor: { isTile: true },
  checkerfloor: { isTile: true },
  woodfence: { model: 'fence' },
  whitefence: { model: 'fence' },
  hedge: { model: 'fence' },
  gate: { model: 'fence', isPassable: true },
  bars: { model: 'fence' },
  bardoor: { model: 'fence', isPassable: true },
  sand: { isTile: true },
  snow: { isTile: true },
  jungle: { isPlant: true, isSeeThrough: true, isPassable: true },
  pawsign: { model: 'figure' },
  elephant: { model: 'figure', isAnimal: true, size: [2, 2, 3] },
  giraffe: { model: 'figure', isAnimal: true, size: [1, 4, 2] },
  lion: { model: 'figure', isAnimal: true, size: [1, 1, 2] },
  zebra: { model: 'figure', isAnimal: true, size: [1, 2, 2] },
  monkey: { model: 'figure', isAnimal: true },
  penguin: { model: 'figure', isAnimal: true },
  cow: { model: 'figure', isAnimal: true, size: [1, 2, 2] },
  pig: { model: 'figure', isAnimal: true },
  rabbit: { model: 'figure', isAnimal: true },
  cat: { model: 'figure', isAnimal: true },
  chicken: { model: 'figure', isAnimal: true },
  sheep: { model: 'figure', isAnimal: true, size: [1, 2, 2] },
  crocodile: { model: 'figure', isAnimal: true, size: [1, 1, 3] },
  bear: { model: 'figure', isAnimal: true, size: [1, 2, 2] },
  trex: { model: 'figure', isAnimal: true, size: [1, 2, 2] },
  triceratops: { model: 'figure', isAnimal: true, size: [1, 2, 2] },
  stegosaurus: { model: 'figure', isAnimal: true, size: [1, 2, 2] },
  longneck: { model: 'figure', isAnimal: true, size: [1, 3, 3] },
  trexegg: { model: 'figure' },
  triceratopsegg: { model: 'figure' },
  stegosaurusegg: { model: 'figure' },
  longneckegg: { model: 'figure' },
  babytrex: { model: 'figure', isAnimal: true },
  babytriceratops: { model: 'figure', isAnimal: true },
  babystegosaurus: { model: 'figure', isAnimal: true },
  babylongneck: { model: 'figure', isAnimal: true },
  ice: { isSeeThrough: true },
  lava: { isGlowing: true },
  mushroom: { isPlant: true, isSeeThrough: true, isPassable: true },
  solidgold: { isGlowing: true },
  woodstairs: { shape: 'stairs' },
  stonestairs: { shape: 'stairs' },
  roofslope: { shape: 'slope' },
  redslope: { shape: 'slope' },
  woodstairsouter: { shape: 'stairsouter' },
  woodstairsinner: { shape: 'stairsinner' },
  stonestairsouter: { shape: 'stairsouter' },
  stonestairsinner: { shape: 'stairsinner' },
  roofslopeouter: { shape: 'slopeouter' },
  roofslopeinner: { shape: 'slopeinner' },
  redslopeouter: { shape: 'slopeouter' },
  redslopeinner: { shape: 'slopeinner' },
};

export const traitsOf = (type: BlockType): Traits => TRAITS[type] ?? {};

export const isTurnable = (type: BlockType) => traitsOf(type).shape !== undefined || traitsOf(type).model === 'figure';
