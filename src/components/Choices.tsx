import { useState, type ReactNode } from 'react';

type Look = 'open' | 'hint' | 'wrong' | 'correct';

interface ChoiceButtonProps {
  label: ReactNode;
  look: Look;
  disabled?: boolean;
  name?: string;
  className?: string;
  onClick: () => void;
}

/** Large answer button. A wrong choice wobbles and fades, and is never marked in red. */
export function ChoiceButton({ label, look, disabled = false, name, className = 'h-16 text-4xl', onClick }: ChoiceButtonProps) {
  const style = {
    open: 'bg-amber-100 text-slate-800 border-amber-300 active:scale-95',
    hint: 'hint bg-amber-100 text-slate-800 border-amber-300 active:scale-95',
    wrong: 'nudge bg-slate-100 text-slate-400 border-slate-200 opacity-60',
    correct: 'bg-green-600 text-white border-green-700',
  }[look];
  return (
    <button
      type="button"
      data-choice
      aria-label={name}
      disabled={disabled || look === 'wrong' || look === 'correct'}
      onClick={onClick}
      className={`grid min-w-0 place-items-center rounded-2xl border-b-4 font-extrabold ${className} ${style}`}
    >
      {label}
    </button>
  );
}

/** After this many wrong tries the right answer starts to glow, so nobody gets stuck. */
export const TRIES_BEFORE_HINT = 2;

export interface Option {
  key: string | number;
  label: ReactNode;
  /** Said aloud when the option is tapped, right or wrong. */
  spoken?: string;
  /** Accessible name when the label is only a picture. */
  name?: string;
}

interface ChoicesProps {
  options: Option[];
  answer: string | number;
  onWrong: (spoken?: string) => void;
  onSolved: (spoken?: string) => void;
  buttonClass?: string;
}

/** A row of answers where exactly one is right. */
export function Choices({ options, answer, onWrong, onSolved, buttonClass }: ChoicesProps) {
  const [wrong, setWrong] = useState<Option['key'][]>([]);
  const [isSolved, setIsSolved] = useState(false);

  const choose = ({ key, spoken }: Option) => {
    if (key === answer) {
      setIsSolved(true);
      onSolved(spoken);
    } else {
      setWrong([...wrong, key]);
      onWrong(spoken);
    }
  };

  const lookOf = (key: Option['key']): Look => {
    if (wrong.includes(key)) return 'wrong';
    if (key !== answer) return 'open';
    if (isSolved) return 'correct';
    return wrong.length >= TRIES_BEFORE_HINT ? 'hint' : 'open';
  };

  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((option) => (
        <ChoiceButton
          key={option.key}
          label={option.label}
          name={option.name}
          look={lookOf(option.key)}
          disabled={isSolved}
          className={buttonClass}
          onClick={() => choose(option)}
        />
      ))}
    </div>
  );
}
