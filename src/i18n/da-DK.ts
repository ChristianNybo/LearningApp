import type { LocaleCode, Word } from '../types';

export const daDK = {
  locale: 'da-DK' as LocaleCode,

  // HUD
  blocksLeft: (count: number) => `${count} klodser tilbage`,
  home: 'Vis hele banen',
  mode: 'Værktøj',
  build: 'Byg',
  break: 'Fjern',
  chooseBlock: 'Vælg klods',
  earn: 'Flere',
  earnLabel: 'Få flere klodser',
  blocks: {
    grass: 'Græs',
    wood: 'Træ',
    brick: 'Mursten',
    glass: 'Glas',
    roof: 'Tag',
    door: 'Dør',
  },

  // Learning rounds
  close: 'Tilbage til at bygge',
  listen: 'Hør igen',
  progress: (current: number, total: number) => `Opgave ${current} af ${total}`,
  outOfBlocks: 'Du har ikke flere klodser. Tryk på den gule knap, og få flere!',
  addition: (a: number, b: number) => `Hvad er ${a} plus ${b}?`,
  subtraction: (a: number, b: number) => `Hvad er ${a} minus ${b}?`,
  missingLetter: (word: string) => `${word}. Hvilket bogstav starter ${word} med?`,
  spellWord: (word: string) => `Stav til ${word}.`,
  praise: ['Flot!', 'Super godt!', 'Ja, det er rigtigt!', 'Hvor er du dygtig!'],
  retry: ['Prøv igen!', 'Næsten! Prøv igen.'],
  reward: (count: number) => `Hurra! Du har fået ${count} klodser!`,

  /**
   * Picture words that sound the way they are spelled. Words with silent letters
   * (hund) or Æ, Ø and Å are left out until there is a harder level for them.
   */
  words: [
    { text: 'SOL', picture: '☀️' },
    { text: 'BIL', picture: '🚗' },
    { text: 'KAT', picture: '🐱' },
    { text: 'IS', picture: '🍦' },
    { text: 'KO', picture: '🐄' },
    { text: 'HUS', picture: '🏠' },
    { text: 'MUS', picture: '🐭' },
    { text: 'BUS', picture: '🚌' },
    { text: 'OST', picture: '🧀' },
    { text: 'SKO', picture: '👟' },
    { text: 'HAT', picture: '🎩' },
    { text: 'BI', picture: '🐝' },
    { text: 'FISK', picture: '🐟' },
    { text: 'GRIS', picture: '🐷' },
    { text: 'SLOT', picture: '🏰' },
    { text: 'BANAN', picture: '🍌' },
    { text: 'ROBOT', picture: '🤖' },
    { text: 'TIGER', picture: '🐯' },
  ] as Word[],
  /** Letters offered as wrong answers. */
  letters: [...'ABDEFGHIKLMNOPRSTUV'],
  /** Letters that sound too alike to be fair alternatives to each other. */
  soundAlikes: ['BP', 'DT', 'GK', 'MN', 'FV', 'EI', 'OU'],
};

/** Every locale must provide the same strings and content. */
export type Strings = typeof daDK;
