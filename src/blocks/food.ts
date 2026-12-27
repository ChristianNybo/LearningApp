import type { BlockType } from '../types';

/** What each animal likes to eat. */
export const FOODS = {
  rabbit: '🥕',
  cat: '🐟',
  monkey: '🍌',
  penguin: '🐟',
  chicken: '🌽',
  pig: '🥔',
  sheep: '🍀',
  cow: '🌼',
  zebra: '🍎',
  lion: '🥩',
  crocodile: '🐟',
  bear: '🍓',
  giraffe: '🍃',
  elephant: '🥜',
  trex: '🥩',
  triceratops: '🌿',
  stegosaurus: '🍄',
  longneck: '🍃',
} as const satisfies Partial<Record<BlockType, string>>;

export type AnimalType = keyof typeof FOODS;
export const ANIMAL_TYPES = Object.keys(FOODS) as AnimalType[];

export const isAnimalType = (type: BlockType): type is AnimalType => type in FOODS;
