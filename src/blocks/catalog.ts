import type { BlockType } from '../types';
import type { Shape } from './shapes';

/** Blocks every child has from the start. */
export const STARTER_BLOCKS: readonly BlockType[] = ['grass', 'wood', 'brick', 'glass', 'roof', 'door'];

export const PACK_IDS = ['colors', 'garden', 'roofs', 'floors', 'castle', 'candy', 'magic'] as const;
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
  { id: 'castle', price: 24, blocks: ['stone', 'gold', 'banner', 'bookshelf'] },
  { id: 'candy', price: 24, blocks: ['chocolate', 'candycane', 'cake', 'sprinkles'] },
  { id: 'magic', price: 32, blocks: ['rainbow', 'star', 'lamp', 'diamond'] },
];

/** What a child can build with. Unlimited blocks also means every pack. */
export const availableBlocks = (ownedPacks: readonly PackId[], creativeMode: boolean): BlockType[] => [
  ...STARTER_BLOCKS,
  ...PACKS.filter(({ id }) => creativeMode || ownedPacks.includes(id)).flatMap(({ blocks }) => blocks),
];

interface Traits {
  /** Set for blocks that are not a whole cube. These can be turned. */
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
  woodstairs: { shape: 'stairs' },
  stonestairs: { shape: 'stairs' },
  roofslope: { shape: 'slope' },
  redslope: { shape: 'slope' },
};

export const traitsOf = (type: BlockType): Traits => TRAITS[type] ?? {};
