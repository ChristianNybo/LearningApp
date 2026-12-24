/** Splits speech into sentences, which are recorded one by one and joined again when played. */
export const sentencesOf = (text: string): string[] => text.split(/(?<=[.!?])\s+/).filter(Boolean);

/** Recordings are found by their words alone, so "Sol!" and "sol." share one. */
export const clipKey = (sentence: string) => sentence.toLowerCase().replace(/[.!?]+$/, '');
