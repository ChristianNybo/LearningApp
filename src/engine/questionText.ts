import type { Strings } from '../i18n';
import type { Challenge } from '../types';

/** What is read aloud when a question appears. */
export function questionText(challenge: Challenge, strings: Strings): string {
  switch (challenge.kind) {
    case 'sum':
      return (challenge.operator === '+' ? strings.addition : strings.subtraction)(challenge.a, challenge.b);
    case 'missing-number':
      return strings.missingNumber(challenge.known, challenge.total);
    case 'sequence':
      return strings.sequence;
    case 'compare':
      return challenge.wantsMost ? strings.most : strings.fewest;
    case 'pattern':
      return strings.pattern;
    case 'find-letter':
      return strings.findLetter(challenge.answer.toLowerCase());
    case 'first-picture':
      return strings.firstPicture(challenge.letter.toLowerCase());
    case 'first-letter':
      return strings.firstLetter(challenge.word.text.toLowerCase());
    case 'full-word':
      return strings.spellWord(challenge.word.text.toLowerCase());
  }
}
