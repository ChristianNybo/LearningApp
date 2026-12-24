export const daDK = {
  blocksLeft: (count: number) => `${count} klodser tilbage`,
  home: 'Vis hele banen',
  mode: 'Værktøj',
  build: 'Byg',
  break: 'Fjern',
  chooseBlock: 'Vælg klods',
  blocks: {
    grass: 'Græs',
    wood: 'Træ',
    brick: 'Mursten',
    glass: 'Glas',
    roof: 'Tag',
    door: 'Dør',
  },
};

/** Every locale must provide the same strings. */
export type Strings = typeof daDK;
