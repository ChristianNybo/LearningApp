import { expect, test } from 'vitest';
import { PACKS } from '../blocks/catalog';
import { ANIMAL_TYPES } from '../blocks/food';
import { questionText } from '../engine/questionText';
import { createRound } from '../engine/round';
import { daDK } from '../i18n/da-DK';
import { FEED_REWARD, MIN_AMOUNT } from '../state/hunger';
import { DEFAULT_SETTINGS } from '../state/settings';
import { allSentences } from './lines';
import recorded from './da-DK.json';
import unrecorded from './unrecorded.json';
import { clipKey, saysLetter, sentencesOf } from './sentences';

const known = allSentences(daDK);
const unknown = (text: string) => sentencesOf(text).filter((sentence) => !saysLetter(sentence) && !known.has(clipKey(sentence)));

test('punctuation and capitals do not matter when finding a clip', () => {
  expect(sentencesOf('s. sol! Flot!').map(clipKey)).toEqual(['s', 'sol', 'flot']);
});

test('everything a question can say is on the recording list', () => {
  const missing = new Set<string>();
  for (const maxNumber of [5, 10, 20] as const) {
    for (const maxWordLength of [3, 5] as const) {
      const settings = {
        math: { ...DEFAULT_SETTINGS.math, maxNumber },
        spelling: { ...DEFAULT_SETTINGS.spelling, maxWordLength },
      };
      for (let i = 0; i < 1500; i++) {
        for (const challenge of createRound(settings, daDK)) {
          unknown(questionText(challenge, daDK)).forEach((text) => missing.add(text));
          if ('choices' in challenge && challenge.kind !== 'pattern') {
            for (const choice of challenge.choices) {
              const text = typeof choice === 'object' ? choice.text : String(choice);
              unknown(`${text.toLowerCase()}. ${daDK.retry[1]}`).forEach((line) => missing.add(line));
            }
          }
        }
      }
    }
  }
  expect([...missing]).toEqual([]);
});

test('everything the shop can say is on the recording list', () => {
  const { shop } = daDK;
  for (const { id, price } of PACKS) {
    const name = shop.packs[id];
    for (let count = 1; count <= price; count++) expect(unknown(shop.missing(name, count))).toEqual([]);
    expect(unknown(`${shop.offer(name, price)} ${shop.bought(shop.several[id] ?? name)}`)).toEqual([]);
  }
});

test('everything said while feeding is on the recording list', () => {
  for (const type of ANIMAL_TYPES) {
    for (let amount = MIN_AMOUNT; amount <= 20; amount++) {
      expect(unknown(`${daDK.hunger.wants(type, amount)} ${amount}. ${daDK.hunger.thanks} ${daDK.reward(FEED_REWARD)}`)).toEqual([]);
    }
  }
});

test('letters are left to the phone', () => {
  expect([...known.keys()].filter(saysLetter)).toEqual([]);
  expect(['s.', 'Find bogstavet å.', '7.', 'is.'].map(saysLetter)).toEqual([true, true, false, false]);
});

test('the recordings match the recording list', () => {
  // The phone says what is left. The recording tool keeps the list: run it with --dry-run after changing a text.
  expect([...known.keys()].filter((key) => !(key in recorded))).toEqual(unrecorded);
  expect(Object.keys(recorded).filter((key) => !known.has(key))).toEqual([]);
});
