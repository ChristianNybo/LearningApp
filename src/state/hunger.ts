import { create } from 'zustand';
import type { AnimalType } from '../blocks/food';

export const MAX_HUNGRY = 3;
/** Blocks for feeding one animal. */
export const FEED_REWARD = 2;
/** The smallest amount asked for, so that there is always something to count. */
export const MIN_AMOUNT = 2;
const FIRST_MS = 15_000;
/** Time between one animal getting hungry and the next. */
const EVERY_MS = 40_000;
/** An animal that has eaten is full for this long. */
const FULL_MS = 120_000;

/** An animal in the world that is shown, by its home. */
export interface Animal {
  key: string;
  type: AnimalType;
}

export interface HungryAnimal extends Animal {
  /** Pieces of food it wants. */
  amount: number;
}

interface HungerState {
  /** Never saved. Animals that are not fed just wait, and nothing bad happens to them. */
  hungry: HungryAnimal[];
  /** The animal that is being fed. */
  feeding: HungryAnimal | null;
  /** Forgets animals that are no longer there. */
  keep: (animals: Animal[]) => void;
  /** Follows animals that have got another key. */
  rehome: (homes: Map<string, string>) => void;
  /** Makes another animal hungry if it is time for it. */
  tick: (animals: Animal[], maxAmount: number, now: number) => void;
  /** Starts feeding an animal. Returns false if it is not hungry. */
  feed: (key: string) => boolean;
  /** The animal has got everything it wanted. */
  finish: (now: number) => void;
  close: () => void;
}

export function createHunger(random: () => number = Math.random) {
  let nextAt = FIRST_MS;
  const fullUntil = new Map<string, number>();
  let lastAmount = 0;

  return create<HungerState>()((set, get) => ({
    hungry: [],
    feeding: null,

    keep: (animals) => {
      const { hungry } = get();
      const left = hungry.filter(({ key, type }) => animals.some((animal) => animal.key === key && animal.type === type));
      if (left.length < hungry.length) set({ hungry: left });
    },

    rehome: (homes) => {
      const follow = <T extends Animal>(animal: T): T => ({ ...animal, key: homes.get(animal.key) ?? animal.key });
      const full = [...fullUntil].map(([key, until]) => [homes.get(key) ?? key, until] as const);
      fullUntil.clear();
      for (const [key, until] of full) fullUntil.set(key, until);
      const { hungry, feeding } = get();
      set({ hungry: hungry.map(follow), feeding: feeding && follow(feeding) });
    },

    tick: (animals, maxAmount, now) => {
      get().keep(animals);
      const { hungry } = get();
      if (now < nextAt || hungry.length >= MAX_HUNGRY) return;
      const ready = animals.filter(
        ({ key }) => (fullUntil.get(key) ?? 0) <= now && hungry.every((other) => other.key !== key),
      );
      const animal = ready[Math.floor(random() * ready.length)];
      if (!animal) return;
      const amounts = Array.from({ length: maxAmount - MIN_AMOUNT + 1 }, (_, i) => MIN_AMOUNT + i).filter((n) => n !== lastAmount);
      lastAmount = amounts[Math.floor(random() * amounts.length)]!;
      nextAt = now + EVERY_MS;
      set({ hungry: [...hungry, { key: animal.key, type: animal.type, amount: lastAmount }] });
    },

    feed: (key) => {
      const animal = get().hungry.find((other) => other.key === key);
      if (!animal) return false;
      set({ feeding: animal });
      return true;
    },

    finish: (now) => {
      const { feeding, hungry } = get();
      if (!feeding) return;
      fullUntil.set(feeding.key, now + FULL_MS);
      // So that a full crowd does not get a new hungry animal the moment one is fed.
      nextAt = Math.max(nextAt, now + EVERY_MS / 2);
      set({ hungry: hungry.filter(({ key }) => key !== feeding.key) });
    },

    close: () => set({ feeding: null }),
  }));
}

export const useHungerStore = createHunger();
