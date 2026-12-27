import { PACKS, traitsOf } from '../blocks/catalog';
import { DINOSAUR_TYPES } from '../blocks/dinosaurs';
import { ANIMAL_TYPES } from '../blocks/food';
import { GUIDE_IDS, GUIDES, typesIn } from '../blocks/guides';
import { REWARD_BLOCKS } from '../engine/round';
import type { Strings } from '../i18n';
import { FEED_REWARD, MIN_AMOUNT } from '../state/hunger';
import { BLOCK_TYPES } from '../types';
import { clipKey, sentencesOf } from './sentences';

const MAX_NUMBER = 20;
/** Wrong answers go up to three above the right one. */
const MAX_CHOICE = MAX_NUMBER + 3;

/** The phone's voice says how many blocks there are above this. */
export const MAX_COUNTED = 30;

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/**
 * Every sentence the game can say, once each, by clip key. This is what gets recorded.
 * Sentences that say a letter are left out: the phone's voice says those more clearly.
 */
export function allSentences(strings: Strings): Map<string, string> {
  const { shop } = strings;
  const words = strings.words.map(({ text }) => text.toLowerCase());
  const highestPrice = Math.max(...PACKS.map(({ price }) => price));

  const texts = [
    ...words.flatMap((word) => [`${word}.`, strings.firstLetter(word), strings.spellWord(word)]),
    ...range(0, MAX_CHOICE).map((n) => `${n}.`),
    ...strings.praise,
    ...strings.retry,
    strings.reward(REWARD_BLOCKS),
    strings.reward(FEED_REWARD),
    strings.hunger.thanks,
    ...range(MIN_AMOUNT, MAX_NUMBER).flatMap((amount) => ANIMAL_TYPES.map((type) => strings.hunger.wants(type, amount))),
    ...DINOSAUR_TYPES.map(strings.egg.laid),
    strings.egg.hatched,
    strings.outOfBlocks,
    strings.haveUnlimited,
    strings.guide.spoken,
    strings.guide.start,
    strings.guide.where,
    ...GUIDE_IDS.map((id) => strings.guide.done(strings.guide.built[id])),
    ...GUIDE_IDS.flatMap((id) => typesIn(GUIDES[id]))
      .map((type) => strings.guide.miss(strings.blocks[type])),
    ...range(0, MAX_COUNTED).map(strings.haveBlocks),
    strings.sequence,
    strings.most,
    strings.fewest,
    strings.pattern,
    strings.builds.spoken,
    shop.spoken,
    strings.town.spoken,
    strings.town.moveSpoken,
    ...BLOCK_TYPES.filter((type) => traitsOf(type).isAnimal).map((type) => strings.animalName(strings.blocks[type])),
    ...PACKS.flatMap(({ id, price }) => [shop.offer(shop.packs[id], price), shop.bought(shop.several[id] ?? shop.packs[id])]),
    ...range(1, highestPrice).flatMap((count) => PACKS.map(({ id }) => shop.missing(shop.packs[id], count))),
    // Smallest numbers first, so that only the hardest sums are missing if recording stops early.
    ...range(2, MAX_NUMBER).flatMap((total) =>
      range(1, total - 1).flatMap((part) => [
        strings.addition(part, total - part),
        strings.subtraction(total, part),
        ...(total > 2 ? [strings.missingNumber(part, total)] : []),
      ]),
    ),
  ];
  const sentences = new Map<string, string>();
  for (const sentence of texts.flatMap(sentencesOf)) {
    if (!sentences.has(clipKey(sentence))) sentences.set(clipKey(sentence), sentence);
  }
  return sentences;
}
