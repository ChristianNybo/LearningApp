import { useState } from 'react';
import { useStrings } from '../i18n';
import type { FirstLetterChallenge, FullWordChallenge, SpellingChallenge, Word } from '../types';
import { ChoiceButton, Choices, TRIES_BEFORE_HINT } from './Choices';
import { SpeakerIcon } from './icons';
import type { QuestionProps } from './MathQuestion';

/** Speech engines read a single small letter by its name. Some call a capital "stort S". */
const sayable = (text: string) => text.toLowerCase();
const letterOptions = (letters: string[]) => letters.map((letter) => ({ key: letter, label: letter, spoken: sayable(letter) }));

function WordPicture({ word, onSay }: { word: Word; onSay: (text: string) => void }) {
  return (
    <button
      type="button"
      aria-label={sayable(word.text)}
      onClick={() => onSay(sayable(word.text))}
      className="mx-auto grid size-36 place-items-center rounded-3xl bg-sky-100 text-8xl active:scale-95"
    >
      {word.picture}
    </button>
  );
}

interface LetterBoxesProps {
  word: string;
  isShown: (index: number) => boolean;
  /** The box to fill next, or null when the word is finished. */
  next: number | null;
  onSay: (text: string) => void;
  /** The letter that is being said right now. */
  reading?: number | null;
}

/** The word in boxes. Letters that are showing can be tapped to hear them. */
function LetterBoxes({ word, isShown, next, onSay, reading = null }: LetterBoxesProps) {
  return (
    <div className="flex justify-center gap-2">
      {[...word].map((letter, i) => (
        <button
          key={i}
          type="button"
          disabled={!isShown(i) || reading !== null}
          onClick={() => onSay(sayable(letter))}
          className={`grid h-16 max-w-14 min-w-0 flex-1 place-items-center rounded-xl border-4 text-4xl font-black transition-transform ${i === reading ? 'reading scale-115 border-green-700 bg-green-700 text-white' : i === next ? 'border-dashed border-amber-400 bg-amber-50' : next === null ? 'border-green-600 text-green-700' : 'border-slate-200'}`}
        >
          {isShown(i) ? letter : ''}
        </button>
      ))}
    </div>
  );
}

function FirstLetter({ challenge, onWrong, onSolved, onSay }: QuestionProps<FirstLetterChallenge>) {
  const { word, answer, choices } = challenge;
  const [isSolved, setIsSolved] = useState(false);
  return (
    <div className="question">
      <WordPicture word={word} onSay={onSay} />
      <div className="flex flex-col gap-4">
        <LetterBoxes word={word.text} isShown={(i) => i > 0 || isSolved} next={isSolved ? null : 0} onSay={onSay} />
        <Choices
          options={letterOptions(choices)}
          answer={answer}
          onWrong={onWrong}
          onSolved={(spoken) => {
            setIsSolved(true);
            onSolved(`${spoken}. ${sayable(word.text)}`);
          }}
        />
      </div>
    </div>
  );
}

interface SpellingProps<T> extends QuestionProps<T> {
  /** The letter of the finished word that is being said right now. */
  reading: number | null;
}

function FullWord({ challenge, onWrong, onSolved, onSay, reading }: SpellingProps<FullWordChallenge>) {
  const { word, tiles } = challenge;
  /** Tiles used correctly so far, by position. */
  const [used, setUsed] = useState<number[]>([]);
  /** Tiles that were wrong for the current letter. */
  const [wrong, setWrong] = useState<number[]>([]);
  const needed = word.text[used.length];

  const choose = (tile: number) => {
    const spoken = sayable(tiles[tile]!);
    if (tiles[tile] !== needed) {
      setWrong([...wrong, tile]);
      onWrong(spoken);
      return;
    }
    setUsed([...used, tile]);
    setWrong([]);
    if (used.length + 1 === word.text.length) onSolved(sayable(word.text), [...word.text].map(sayable));
    else onSay(spoken);
  };

  return (
    <div className="question">
      <WordPicture word={word} onSay={onSay} />
      <div className="flex flex-col gap-4">
        <LetterBoxes
          word={word.text}
          isShown={(i) => i < used.length}
          next={needed === undefined ? null : used.length}
          onSay={onSay}
          reading={reading}
        />
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
          {tiles.map((letter, i) => {
            const isHint = letter === needed && wrong.length >= TRIES_BEFORE_HINT;
            return (
              <ChoiceButton
                key={i}
                label={letter}
                look={used.includes(i) ? 'correct' : wrong.includes(i) ? 'wrong' : isHint ? 'hint' : 'open'}
                disabled={needed === undefined}
                onClick={() => choose(i)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SpellingQuestion(props: SpellingProps<SpellingChallenge>) {
  const strings = useStrings();
  const { challenge, onWrong, onSolved, onSay } = props;

  switch (challenge.kind) {
    case 'first-letter':
      return <FirstLetter {...props} challenge={challenge} />;
    case 'full-word':
      return <FullWord {...props} challenge={challenge} />;
    case 'find-letter':
      return (
        <div className="question">
          <button
            type="button"
            aria-label={strings.listen}
            onClick={() => onSay(strings.findLetter(sayable(challenge.answer)))}
            className="mx-auto grid size-32 place-items-center rounded-full bg-sky-100 text-sky-700 active:scale-95 [&_svg]:size-20"
          >
            <SpeakerIcon />
          </button>
          <Choices
            options={letterOptions(challenge.choices)}
            answer={challenge.answer}
            onWrong={onWrong}
            onSolved={onSolved}
            buttonClass="h-20 text-5xl"
          />
        </div>
      );
    case 'first-picture':
      return (
        <div className="question">
          <button
            type="button"
            onClick={() => onSay(sayable(challenge.letter))}
            className="mx-auto grid size-32 place-items-center rounded-3xl bg-sky-100 text-8xl font-black text-sky-800 active:scale-95"
          >
            {challenge.letter}
          </button>
          <Choices
            options={challenge.choices.map(({ text, picture }) => ({
              key: text,
              label: picture,
              name: sayable(text),
              spoken: sayable(text),
            }))}
            answer={challenge.answer.text}
            onWrong={onWrong}
            onSolved={(spoken) => onSolved(`${sayable(challenge.letter)}. ${spoken}`)}
            buttonClass="h-20 text-5xl"
          />
        </div>
      );
  }
}
