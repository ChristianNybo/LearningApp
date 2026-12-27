import type { BlockType } from '../types';

/** Dinosaurs that lay eggs, with the egg and the little one that comes out of it. Neither can be bought. */
export const DINOSAURS = {
  trex: { egg: 'trexegg', baby: 'babytrex' },
  triceratops: { egg: 'triceratopsegg', baby: 'babytriceratops' },
  stegosaurus: { egg: 'stegosaurusegg', baby: 'babystegosaurus' },
  longneck: { egg: 'longneckegg', baby: 'babylongneck' },
} as const satisfies Partial<Record<BlockType, { egg: BlockType; baby: BlockType }>>;

export type DinosaurType = keyof typeof DINOSAURS;
export const DINOSAUR_TYPES = Object.keys(DINOSAURS) as DinosaurType[];

export const isDinosaur = (type: BlockType): type is DinosaurType => type in DINOSAURS;

/** The dinosaur that laid an egg, or null for any other block. */
export const layerOf = (type: BlockType): DinosaurType | null =>
  DINOSAUR_TYPES.find((dinosaur) => DINOSAURS[dinosaur].egg === type) ?? null;
