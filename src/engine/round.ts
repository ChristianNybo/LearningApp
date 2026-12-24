import type { Challenge, LearningSettings } from '../types';
import { createMath } from './math';
import { pick, shuffle, type Random } from './random';
import { createSpelling, type SpellingContent } from './spelling';

export const REWARD_BLOCKS = 8;

/**
 * One round is a math question and a spelling question, in random order.
 * `recent` holds the latest questions, newest last. None of them are repeated, and the
 * kinds of question from the last round are avoided when others are turned on.
 */
export function createRound(
  settings: LearningSettings,
  content: SpellingContent,
  recent: readonly Challenge[] = [],
  random: Random = Math.random,
): Challenge[] {
  const lastKinds: string[] = recent.slice(-2).map(({ kind }) => kind);
  const choose = <K extends string>(kinds: readonly K[]): K => {
    const fresh = kinds.filter((kind) => !lastKinds.includes(kind));
    return pick(random, fresh.length > 0 ? fresh : kinds);
  };
  const avoidRepeats = <T extends Challenge>(create: () => T): T => {
    let challenge = create();
    for (let i = 0; i < 30 && recent.some(({ id }) => id === challenge.id); i++) challenge = create();
    return challenge;
  };
  const mathKind = choose(settings.math.kinds);
  const spellingKind = choose(settings.spelling.kinds);
  return shuffle<Challenge>(random, [
    avoidRepeats(() => createMath(mathKind, settings.math, random)),
    avoidRepeats(() => createSpelling(spellingKind, settings.spelling, content, random)),
  ]);
}
