import { useState } from 'react';
import { useStrings } from '../i18n';
import type { MathChallenge, MissingNumberChallenge, SumChallenge } from '../types';
import { Choices } from './Choices';

export interface QuestionProps<C> {
  challenge: C;
  onWrong: (spoken?: string) => void;
  /** `letters` are said one by one before the rest. */
  onSolved: (spoken?: string, letters?: string[]) => void;
  onSay: (text: string) => void;
}

const numberOptions = (choices: number[]) => choices.map((n) => ({ key: n, label: n, spoken: String(n) }));

/** Smaller pictures when there are many, so that the question still fits on a small phone. */
const pictureSize = (count: number) => (count > 10 ? 'size-9 text-2xl' : 'size-11 text-3xl');

interface CountingProps {
  picture: string;
  /** Sizes of the groups, which are joined by a plus sign. */
  groups: number[];
  /** Items from this one on are crossed out. */
  crossedFrom?: number;
  onSay: (text: string) => void;
}

/** Pictures in rows of five that count aloud when tapped. */
function CountingPictures({ picture, groups, crossedFrom = Infinity, onSay }: CountingProps) {
  /** Pictures the child has tapped, in counting order. */
  const [counted, setCounted] = useState<number[]>([]);
  const total = groups.reduce((sum, size) => sum + size, 0);
  const countable = Math.min(total, crossedFrom);

  const count = (item: number) => {
    // Tapping again after everything is counted starts over.
    const next = counted.includes(item) ? (counted.length === countable ? [item] : counted) : [...counted, item];
    setCounted(next);
    onSay(String(next.indexOf(item) + 1));
  };

  return groups.map((size, group) => {
    const first = groups.slice(0, group).reduce((sum, n) => sum + n, 0);
    return (
      <div key={group} className="contents">
        {group > 0 && (
          <span aria-hidden className="text-3xl leading-none font-black text-slate-500">
            +
          </span>
        )}
        <div className="grid grid-cols-5 gap-1">
          {Array.from({ length: size }, (_, i) => {
            const item = first + i;
            const isCrossed = item >= crossedFrom;
            const number = counted.indexOf(item) + 1;
            return (
              <button
                key={item}
                type="button"
                aria-label={picture}
                disabled={isCrossed}
                onClick={() => count(item)}
                className={`relative grid place-items-center rounded-xl ${pictureSize(total)} ${number ? 'bg-sky-100' : ''}`}
              >
                <span className={isCrossed ? 'opacity-30 grayscale' : ''}>{picture}</span>
                {isCrossed && <span className="absolute h-1 w-10 -rotate-45 rounded bg-slate-500" />}
                {number > 0 && (
                  <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-sky-700 text-xs font-bold text-white">
                    {number}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  });
}

function Sum({ challenge, onWrong, onSolved, onSay }: QuestionProps<SumChallenge>) {
  const { a, b, operator, answer, choices, picture } = challenge;
  const [isSolved, setIsSolved] = useState(false);
  return (
    <div className="question">
      <div className="flex flex-col items-center gap-2">
        {operator === '+' ? (
          <CountingPictures picture={picture} groups={[a, b]} onSay={onSay} />
        ) : (
          <CountingPictures picture={picture} groups={[a]} crossedFrom={answer} onSay={onSay} />
        )}
      </div>
      <div className="flex flex-col gap-4">
        <p className="text-center text-5xl font-black tabular-nums">
          {a} {operator === '-' ? '−' : '+'} {b} = {isSolved ? <span className="text-green-700">{answer}</span> : '?'}
        </p>
        <Choices
          options={numberOptions(choices)}
          answer={answer}
          onWrong={onWrong}
          onSolved={(spoken) => {
            setIsSolved(true);
            onSolved(spoken);
          }}
        />
      </div>
    </div>
  );
}

function MissingNumber({ challenge, onWrong, onSolved }: QuestionProps<MissingNumberChallenge>) {
  const { known, total, answer, choices, picture } = challenge;
  const [isSolved, setIsSolved] = useState(false);
  return (
    <div className="question">
      {/* The empty places are what is missing, so they can be counted. */}
      <div className="mx-auto grid grid-cols-5 gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`grid place-items-center ${pictureSize(total)}`}>
            {i < known || isSolved ? picture : <span className="size-4/5 rounded-full border-3 border-dashed border-amber-500 bg-amber-50" />}
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-4">
        <p className="text-center text-5xl font-black tabular-nums">
          {known} + {isSolved ? <span className="text-green-700">{answer}</span> : '?'} = {total}
        </p>
        <Choices
          options={numberOptions(choices)}
          answer={answer}
          onWrong={onWrong}
          onSolved={(spoken) => {
            setIsSolved(true);
            onSolved(spoken);
          }}
        />
      </div>
    </div>
  );
}

export function MathQuestion(props: QuestionProps<MathChallenge>) {
  const strings = useStrings();
  const { challenge, onWrong, onSolved, onSay } = props;
  const [isSolved, setIsSolved] = useState(false);
  const solve = (spoken?: string) => {
    setIsSolved(true);
    onSolved(spoken);
  };

  switch (challenge.kind) {
    case 'sum':
      return <Sum {...props} challenge={challenge} />;
    case 'missing-number':
      return <MissingNumber {...props} challenge={challenge} />;
    case 'sequence':
      return (
        <div className="question">
          <div className="grid grid-cols-4 gap-2">
            {challenge.numbers.map((n, i) => {
              const isHidden = i === challenge.missing && !isSolved;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={isHidden}
                  onClick={() => onSay(String(n))}
                  className={`h-18 rounded-2xl border-4 text-4xl font-black tabular-nums ${i !== challenge.missing ? 'border-sky-200 bg-sky-50' : isSolved ? 'border-green-600 text-green-700' : 'border-dashed border-amber-400 bg-amber-50'}`}
                >
                  {isHidden ? '?' : n}
                </button>
              );
            })}
          </div>
          <Choices options={numberOptions(challenge.choices)} answer={challenge.answer} onWrong={onWrong} onSolved={solve} />
        </div>
      );
    case 'compare':
      return (
        <Choices
          buttonClass="p-2 min-h-32"
          options={challenge.counts.map((count, i) => ({
            key: i,
            name: strings.group(count),
            spoken: String(count),
            label: (
              <span className="grid grid-cols-4 gap-x-1 text-2xl sm:text-3xl">
                {Array.from({ length: count }, (_, item) => (
                  <span key={item}>{challenge.pictures[i]}</span>
                ))}
              </span>
            ),
          }))}
          answer={challenge.answer}
          onWrong={onWrong}
          onSolved={onSolved}
        />
      );
    case 'pattern':
      return (
        <div className="question">
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-4xl">
            {challenge.shown.map((picture, i) => (
              <span key={i}>{picture}</span>
            ))}
            <span
              className={`grid size-14 place-items-center rounded-2xl border-4 font-black ${isSolved ? 'border-green-600' : 'border-dashed border-amber-400 bg-amber-50'}`}
            >
              {isSolved ? challenge.answer : '?'}
            </span>
          </div>
          <Choices
            options={challenge.choices.map((picture) => ({ key: picture, label: picture }))}
            answer={challenge.answer}
            onWrong={onWrong}
            onSolved={solve}
          />
        </div>
      );
  }
}
