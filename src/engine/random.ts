/** Returns a number from 0 up to but not including 1, like Math.random. */
export type Random = () => number;

export const between = (random: Random, min: number, max: number) => min + Math.floor(random() * (max - min + 1));

export const pick = <T,>(random: Random, items: readonly T[]): T => items[between(random, 0, items.length - 1)]!;

export function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = between(random, 0, i);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
