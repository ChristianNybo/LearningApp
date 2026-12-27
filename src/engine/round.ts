import type { Challenge, LearningSettings } from '../types';
import { createMath } from './math';
import { pick, shuffle, type Random } from './random';
import { createSpelling, type SpellingContent } from './spelling';

export const REWARD_BLOCKS = 8;

/** Helps to ask something else than the `recent` questions. */
function variety(recent: readonly Challenge[], random: Random) {
  const lastKinds: string[] = recent.slice(-2).map(({ kind }) => kind);
  return {
    choose: <K extends string>(kinds: readonly K[]): K => {
      const fresh = kinds.filter((kind) => !lastKinds.includes(kind));
      return pick(random, fresh.length > 0 ? fresh : kinds);
    },
    avoidRepeats: <T extends Challenge>(create: () => T): T => {
      let challenge = create();
      for (let i = 0; i < 30 && recent.some(({ id }) => id === challenge.id); i++) challenge = create();
      return challenge;
    },
  };
}

/** Only spelling questions, all different. */
export function createSpellingRound(
  count: number,
  { spelling }: LearningSettings,
  content: SpellingContent,
  recent: readonly Challenge[] = [],
  random: Random = Math.random,
): Challenge[] {
  const round: Challenge[] = [];
  for (let i = 0; i < count; i++) {
    const { choose, avoidRepeats } = variety([...recent, ...round], random);
    const kind = choose(spelling.kinds);
    round.push(avoidRepeats(() => createSpelling(kind, spelling, content, random)));
  }
  return round;
}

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
  const { choose, avoidRepeats } = variety(recent, random);
  const mathKind = choose(settings.math.kinds);
  const spellingKind = choose(settings.spelling.kinds);
  return shuffle<Challenge>(random, [
    avoidRepeats(() => createMath(mathKind, settings.math, random)),
    avoidRepeats(() => createSpelling(spellingKind, settings.spelling, content, random)),
  ]);
}
