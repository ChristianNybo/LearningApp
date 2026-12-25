import { LOCALE_CODES, MATH_KINDS, SPELLING_KINDS, type GameSettings, type SpellingKind } from '../types';

export const DEFAULT_SETTINGS: GameSettings = {
  locale: 'da-DK',
  creativeMode: false,
  walkPad: 'left',
  math: { maxNumber: 10, allowSubtraction: true, kinds: [...MATH_KINDS] },
  spelling: { maxWordLength: 3, kinds: [...SPELLING_KINDS] },
};

const oneOf = <T,>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Keeps the known kinds in order. An empty or missing list means the fallback. */
function someOf<T>(value: unknown, allowed: readonly T[], fallback: T[]): T[] {
  const chosen = Array.isArray(value) ? allowed.filter((item) => value.includes(item)) : [];
  return chosen.length > 0 ? chosen : fallback;
}

/** Before there were several kinds, a single `mode` was saved. "mixed" becomes every kind. */
const OLD_MODES: Record<string, SpellingKind[]> = { 'missing-letter': ['first-letter'], 'full-word': ['full-word'] };

/** Reads saved settings, using the default for anything missing or damaged. */
export function parseSettings(value: unknown): GameSettings {
  const saved = (value ?? {}) as {
    locale?: unknown;
    creativeMode?: unknown;
    walkPad?: unknown;
    math?: Record<string, unknown>;
    spelling?: Record<string, unknown>;
  };
  const { locale, creativeMode, walkPad, math, spelling } = DEFAULT_SETTINGS;
  return {
    locale: oneOf(saved.locale, LOCALE_CODES, locale),
    creativeMode: oneOf(saved.creativeMode, [true, false], creativeMode),
    walkPad: oneOf(saved.walkPad, ['left', 'right'], walkPad),
    math: {
      maxNumber: oneOf(saved.math?.maxNumber, [5, 10, 20], math.maxNumber),
      allowSubtraction: oneOf(saved.math?.allowSubtraction, [true, false], math.allowSubtraction),
      kinds: someOf(saved.math?.kinds, MATH_KINDS, math.kinds),
    },
    spelling: {
      maxWordLength: oneOf(saved.spelling?.maxWordLength, [3, 5], spelling.maxWordLength),
      kinds: someOf(saved.spelling?.kinds, SPELLING_KINDS, OLD_MODES[String(saved.spelling?.mode)] ?? spelling.kinds),
    },
  };
}
