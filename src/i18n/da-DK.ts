import type { LocaleCode, Word } from '../types';

export const daDK = {
  locale: 'da-DK' as LocaleCode,

  // HUD
  blocksLeft: (count: number) => `${count} klodser tilbage`,
  unlimitedBlocks: 'Ubegrænsede klodser',
  home: 'Vis hele banen',
  walkPad: 'Gå rundt',
  walk: 'Gå',
  enterWalk: 'Gå rundt på banen',
  overview: 'Overblik',
  leaveWalk: 'Se banen oppefra',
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

  // Builds
  builds: {
    button: 'Mine byggerier',
    title: 'Mine byggerier',
    spoken: 'Vælg et byggeri, eller lav et nyt.',
    new: 'Lav et nyt byggeri',
    newShort: 'Nyt',
    open: (id: number) => `Åbn byggeri ${id}`,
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

  parents: {
    open: 'Forældremenu: hold nede i 3 sekunder',
    holdHint: 'For voksne: hold knappen nede i 3 sekunder',
    title: 'Til forældre',
    close: 'Luk forældremenu',
    done: 'Færdig',
    math: 'Regning',
    maxNumber: 'Tal op til',
    operations: 'Opgaver',
    additionOnly: 'Kun plus',
    additionAndSubtraction: 'Plus og minus',
    spelling: 'Stavning',
    wordLength: 'Ordenes længde',
    shortWords: '2–3 bogstaver',
    longWords: '4–5 bogstaver',
    spellingMode: 'Opgavetype',
    firstLetter: 'Første bogstav',
    fullWord: 'Hele ordet',
    mixed: 'Blandet',
    controls: 'Styring',
    walkPad: 'Piletaster i gå-tilstand',
    left: 'Venstre',
    right: 'Højre',
    building: 'Byggeri',
    blockSupply: 'Klodser',
    earnBlocks: 'Optjenes',
    unlimited: 'Ubegrænsede',
    clear: 'Ryd banen',
    nothingToClear: 'Banen er tom',
    clearQuestion: (count: number) =>
      `Vil du fjerne ${count === 1 ? 'den ene klods' : `alle ${count} klodser`} fra banen? Det kan ikke fortrydes.`,
    keep: 'Nej, behold',
    confirmClear: 'Ja, ryd banen',
    deleteBuild: 'Slet et byggeri',
    deleteNumber: (id: number) => `Slet byggeri ${id}`,
    deleteQuestion: (id: number) =>
      `Vil du slette byggeri ${id}? Klodserne kommer tilbage i puljen, men byggeriet kan ikke genskabes.`,
    confirmDelete: 'Ja, slet',
    backup: 'Sikkerhedskopi',
    backupHelp: 'Gemmer alle byggerier, klodser og indstillinger i en fil, som du kan lægge i Filer eller sende til dig selv.',
    makeBackup: 'Gem kopi',
    restoreBackup: 'Hent kopi',
    backupMade: 'Kontrollér, at filen ligger der, hvor du gemte den.',
    backupUnreadable: 'Filen er ikke en sikkerhedskopi fra spillet. Intet er ændret.',
    backupRestored: 'Kopien er hentet.',
    restoreQuestion: (builds: number, blocks: number) =>
      `Kopien har ${builds} ${builds === 1 ? 'byggeri' : 'byggerier'} med i alt ${blocks} klodser. Den erstatter alt, hvad der er i spillet nu.`,
    cancel: 'Annuller',
    confirmRestore: 'Ja, hent kopien',
    undoRestore: 'Fortryd, og gå tilbage',
    restoreUndone: 'Spillet er, som det var før.',
  },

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
    { text: 'HEST', picture: '🐴' },
    { text: 'KANIN', picture: '🐰' },
    { text: 'PANDA', picture: '🐼' },
    { text: 'TOMAT', picture: '🍅' },
    { text: 'SALAT', picture: '🥗' },
    { text: 'KRONE', picture: '👑' },
    { text: 'KAMEL', picture: '🐪' },
  ] as Word[],
  /** Letters offered as wrong answers. */
  letters: [...'ABDEFGHIKLMNOPRSTUV'],
  /** Letters that sound too alike to be fair alternatives to each other. */
  soundAlikes: ['BP', 'DT', 'GK', 'MN', 'FV', 'EI', 'OU'],
};

/** Every locale must provide the same strings and content. */
export type Strings = typeof daDK;
