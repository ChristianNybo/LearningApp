import type { GameSettings } from '../types';

export const DEFAULT_SETTINGS: GameSettings = {
  creativeMode: false,
  walkPad: 'left',
  math: { maxNumber: 10, allowSubtraction: true },
  spelling: { maxWordLength: 3, mode: 'mixed' },
};

const oneOf = <T,>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Reads saved settings, using the default for anything missing or damaged. */
export function parseSettings(value: unknown): GameSettings {
  const saved = (value ?? {}) as {
    creativeMode?: unknown;
    walkPad?: unknown;
    math?: Record<string, unknown>;
    spelling?: Record<string, unknown>;
  };
  const { creativeMode, walkPad, math, spelling } = DEFAULT_SETTINGS;
  return {
    creativeMode: oneOf(saved.creativeMode, [true, false], creativeMode),
    walkPad: oneOf(saved.walkPad, ['left', 'right', 'hidden'], walkPad),
    math: {
      maxNumber: oneOf(saved.math?.maxNumber, [5, 10, 20], math.maxNumber),
      allowSubtraction: oneOf(saved.math?.allowSubtraction, [true, false], math.allowSubtraction),
    },
    spelling: {
      maxWordLength: oneOf(saved.spelling?.maxWordLength, [3, 5], spelling.maxWordLength),
      mode: oneOf(saved.spelling?.mode, ['missing-letter', 'full-word', 'mixed'], spelling.mode),
    },
  };
}
