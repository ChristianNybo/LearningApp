export type ChoiceState = 'open' | 'wrong' | 'correct';

interface Props {
  label: string | number;
  state: ChoiceState;
  disabled?: boolean;
  onClick: () => void;
}

/** Large answer button. A wrong choice wobbles and fades, and is never marked in red. */
export function ChoiceButton({ label, state, disabled = false, onClick }: Props) {
  const look = {
    open: 'bg-amber-100 text-slate-800 border-amber-300 active:scale-95',
    wrong: 'nudge bg-slate-100 text-slate-400 border-slate-200 opacity-60',
    correct: 'bg-green-600 text-white border-green-700',
  }[state];
  return (
    <button
      type="button"
      disabled={disabled || state !== 'open'}
      onClick={onClick}
      className={`h-16 min-w-0 rounded-2xl border-b-4 text-4xl font-extrabold sm:h-20 landscape:max-h-16 ${look}`}
    >
      {label}
    </button>
  );
}
