import type { BlockType } from '../types';
import type { Shape } from './shapes';

/** Blocks every child has from the start. */
export const STARTER_BLOCKS: readonly BlockType[] = ['grass', 'wood', 'brick', 'glass', 'roof', 'door'];

export const PACK_IDS = ['colors', 'garden', 'roofs', 'floors', 'fences', 'castle', 'candy', 'magic', 'zoo', 'animals'] as const;
export type PackId = (typeof PACK_IDS)[number];

export interface Pack {
  id: PackId;
  /** Paid once from the shared block pool. One question round earns 8. */
  price: number;
  blocks: readonly BlockType[];
}

/** Shop order: cheapest first, so the first goal is close. */
export const PACKS: readonly Pack[] = [
  { id: 'colors', price: 8, blocks: ['red', 'yellow', 'blue', 'pink'] },
  { id: 'garden', price: 16, blocks: ['flower', 'leaves', 'log', 'water'] },
  { id: 'roofs', price: 16, blocks: ['woodstairs', 'stonestairs', 'roofslope', 'redslope'] },
  { id: 'floors', price: 16, blocks: ['road', 'pavement', 'woodfloor', 'checkerfloor'] },
  { id: 'fences', price: 16, blocks: ['woodfence', 'whitefence', 'hedge', 'gate'] },
  { id: 'castle', price: 24, blocks: ['stone', 'gold', 'banner', 'bookshelf'] },
  { id: 'candy', price: 24, blocks: ['chocolate', 'candycane', 'cake', 'sprinkles'] },
  { id: 'magic', price: 32, blocks: ['rainbow', 'star', 'lamp', 'diamond'] },
  { id: 'zoo', price: 32, blocks: ['bars', 'bardoor', 'rock', 'hay', 'sand', 'snow', 'jungle', 'pawsign'] },
  { id: 'animals', price: 32, blocks: ['elephant', 'giraffe', 'lion', 'zebra', 'monkey', 'penguin', 'cow', 'pig'] },
];

/** Blocks that share a tab. */
interface BlockGroup {
  id: PackId | 'starter';
  /** The block shown on the tab. */
  icon: BlockType;
  blocks: readonly BlockType[];
}

/** What a child can build with, tab by tab. Unlimited blocks also means every pack. */
export const blockGroups = (ownedPacks: readonly PackId[], creativeMode: boolean): BlockGroup[] => [
  { id: 'starter', icon: 'brick', blocks: STARTER_BLOCKS },
  ...PACKS.filter(({ id }) => creativeMode || ownedPacks.includes(id)).map(({ id, blocks }) => ({
    id,
    icon: blocks[0]!,
    blocks,
  })),
];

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
  woodstairs: { shape: 'stairs' },
  stonestairs: { shape: 'stairs' },
  roofslope: { shape: 'slope' },
  redslope: { shape: 'slope' },
};

export const traitsOf = (type: BlockType): Traits => TRAITS[type] ?? {};

export const isTurnable = (type: BlockType) => traitsOf(type).shape !== undefined || traitsOf(type).model === 'figure';
