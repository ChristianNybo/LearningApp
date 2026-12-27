import { create } from 'zustand';
import { DINOSAUR_TYPES, type DinosaurType } from '../blocks/dinosaurs';

/** Time from when a dinosaur is there without an egg until it lays one. Different each time. */
export const MIN_LAY_MS = 60_000;
export const MAX_LAY_MS = 120_000;
/** Shortest time between two eggs, so that each one is noticed and heard. */
export const LAY_GAP_MS = 15_000;
/** Spelling questions to answer before an egg hatches. */
export const EGG_QUESTIONS = 5;

export interface Egg {
  key: string;
  type: DinosaurType;
}

interface EggState {
  /** The egg whose questions are being answered. */
  hatching: Egg | null;
  /** Questions answered so far. There is only one egg of each kind, so closing them half way loses nothing. */
  solved: Partial<Record<DinosaurType, number>>;
  /** The last egg that was laid. A new object each time. */
  laid: { type: DinosaurType } | null;
  open: (egg: Egg) => void;
  close: () => void;
  solve: (type: DinosaurType) => void;
  /** A new egg starts from the first question. */
  announce: (type: DinosaurType) => void;
}

export const useEggStore = create<EggState>()((set, get) => ({
  hatching: null,
  solved: {},
  laid: null,
  open: (hatching) => set({ hatching }),
  close: () => set({ hatching: null }),
  solve: (type) => set({ solved: { ...get().solved, [type]: (get().solved[type] ?? 0) + 1 } }),
  announce: (type) => set({ laid: { type }, solved: { ...get().solved, [type]: 0 } }),
}));

/** Keeps the time for each kind of dinosaur. */
export function createNest(random: () => number = Math.random) {
  const dueAt = new Map<DinosaurType, number>();
  let quietUntil = 0;
  return {
    /**
     * The kinds that should lay an egg now, the one that has waited longest first, given which ones are here
     * and which already have an egg somewhere.
     */
    due(here: ReadonlySet<DinosaurType>, withEgg: ReadonlySet<DinosaurType>, now: number): DinosaurType[] {
      for (const type of DINOSAUR_TYPES) {
        if (!here.has(type) || withEgg.has(type)) dueAt.delete(type);
        else if (!dueAt.has(type)) dueAt.set(type, now + MIN_LAY_MS + random() * (MAX_LAY_MS - MIN_LAY_MS));
      }
      if (now < quietUntil) return [];
      return [...dueAt].filter(([, at]) => now >= at).sort(([, a], [, b]) => a - b).map(([type]) => type);
    },
    /** An egg was laid, so the others wait a little. */
    laid(now: number) {
      quietUntil = now + LAY_GAP_MS;
    },
  };
}
