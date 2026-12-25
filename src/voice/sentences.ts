/** Splits speech into sentences, which are recorded one by one and joined again when played. */
export const sentencesOf = (text: string): string[] => text.split(/(?<=[.!?])\s+/).filter(Boolean);

/** Recordings are found by their words alone, so "Sol!" and "sol." share one. */
export const clipKey = (sentence: string) => sentence.toLowerCase().replace(/[.!?]+$/, '');

/** True for a letter on its own, and for a question that ends with one, such as "Find bogstavet s." */
export const saysLetter = (sentence: string) => /(^|\s)\p{L}$/u.test(clipKey(sentence));
