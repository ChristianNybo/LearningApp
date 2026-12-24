import { useState } from 'react';
import type { FullWordChallenge, MissingLetterChallenge } from '../types';
import { ChoiceButton } from './ChoiceButton';

interface Props {
  challenge: MissingLetterChallenge | FullWordChallenge;
  onWrong: () => void;
  onSolved: (word: string) => void;
  onSay: (text: string) => void;
}

export function SpellingQuestion({ challenge, onWrong, onSolved, onSay }: Props) {
  const { word } = challenge;
  const isFullWord = challenge.kind === 'full-word';
  const tiles = isFullWord ? challenge.tiles : challenge.choices;
  const spoken = word.text.toLowerCase();
  /** Tiles used correctly so far, by position. */
  const [used, setUsed] = useState<number[]>([]);
  /** Tiles that were wrong for the current letter. */
  const [wrong, setWrong] = useState<number[]>([]);

  const needed = isFullWord ? word.text.length : 1;
  const isSolved = used.length === needed;

  const choose = (tile: number) => {
    if (tiles[tile] !== word.text[used.length]) {
      setWrong([...wrong, tile]);
      onWrong();
      return;
    }
    const next = [...used, tile];
    setUsed(next);
    setWrong([]);
    if (next.length === needed) onSolved(spoken);
  };

  return (
    <div className="question">
      <button
        type="button"
        aria-label={spoken}
        onClick={() => onSay(spoken)}
        className="mx-auto grid size-36 place-items-center rounded-3xl bg-sky-100 text-8xl active:scale-95"
      >
        {word.picture}
      </button>
      <div className="flex flex-col gap-4">
        <div className="flex justify-center gap-2">
          {[...word.text].map((letter, i) => {
            const isFilled = isFullWord ? i < used.length : i > 0 || isSolved;
            const isNext = !isSolved && i === used.length;
            return (
              <span
                key={i}
                className={`grid h-16 max-w-14 min-w-0 flex-1 place-items-center rounded-xl border-4 text-4xl font-black ${isNext ? 'border-dashed border-amber-400 bg-amber-50' : isSolved ? 'border-green-600 text-green-700' : 'border-slate-200 text-slate-800'}`}
              >
                {isFilled ? letter : ''}
              </span>
            );
          })}
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
          {tiles.map((letter, i) => (
            <ChoiceButton
              key={i}
              label={letter}
              state={used.includes(i) ? 'correct' : wrong.includes(i) ? 'wrong' : 'open'}
              disabled={isSolved}
              onClick={() => choose(i)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
