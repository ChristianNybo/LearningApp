import { useState } from 'react';
import type { MathChallenge } from '../types';
import { ChoiceButton } from './ChoiceButton';

interface Props {
  challenge: MathChallenge;
  onWrong: () => void;
  onSolved: () => void;
  onSay: (text: string) => void;
}

export function MathQuestion({ challenge, onWrong, onSolved, onSay }: Props) {
  const { a, b, operator, answer, choices, picture } = challenge;
  const [wrong, setWrong] = useState<number[]>([]);
  const [isSolved, setIsSolved] = useState(false);
  /** Pictures the child has tapped, in counting order. */
  const [counted, setCounted] = useState<number[]>([]);

  // Smaller pictures when there are many, so that the question still fits on a small phone.
  const pictureSize = (operator === '+' ? answer : a) > 10 ? 'size-9 text-2xl' : 'size-11 text-3xl';

  const choose = (choice: number) => {
    if (choice === answer) {
      setIsSolved(true);
      onSolved();
    } else {
      setWrong([...wrong, choice]);
      onWrong();
    }
  };

  const count = (item: number) => {
    if (isSolved) return;
    // Tapping again after everything is counted starts over.
    const next = counted.includes(item) ? (counted.length === answer ? [item] : counted) : [...counted, item];
    setCounted(next);
    onSay(String(next.indexOf(item) + 1));
  };

  const renderGroup = (first: number, size: number) => (
    <div className="grid grid-cols-5 gap-1">
      {Array.from({ length: size }, (_, i) => {
        const item = first + i;
        const isTakenAway = operator === '-' && item >= answer;
        const number = counted.indexOf(item) + 1;
        return (
          <button
            key={item}
            type="button"
            aria-label={picture}
            disabled={isTakenAway}
            onClick={() => count(item)}
            className={`relative grid place-items-center rounded-xl ${pictureSize} ${number ? 'bg-sky-100' : ''}`}
          >
            <span className={isTakenAway ? 'opacity-30 grayscale' : ''}>{picture}</span>
            {isTakenAway && <span className="absolute h-1 w-10 -rotate-45 rounded bg-slate-500" />}
            {number > 0 && (
              <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-sky-700 text-xs font-bold text-white">
                {number}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="question">
      <div className="flex flex-col items-center gap-2">
        {renderGroup(0, a)}
        {operator === '+' && (
          <>
            <span aria-hidden className="text-3xl leading-none font-black text-slate-500">
              +
            </span>
            {renderGroup(a, b)}
          </>
        )}
      </div>
      <div className="flex flex-col gap-4">
        <p className="text-center text-5xl font-black text-slate-800 tabular-nums">
          {a} {operator === '-' ? '−' : '+'} {b} = {isSolved ? <span className="text-green-700">{answer}</span> : '?'}
        </p>
        <div className="grid grid-cols-4 gap-2">
          {choices.map((choice) => (
            <ChoiceButton
              key={choice}
              label={choice}
              state={isSolved && choice === answer ? 'correct' : wrong.includes(choice) ? 'wrong' : 'open'}
              disabled={isSolved}
              onClick={() => choose(choice)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
