import { useEffect, useRef, useState } from 'react';
import { useStrings } from '../i18n';
import { GearIcon } from './icons';

const HOLD_MS = 3000;
const HINT_MS = 2500;

/** Settings button that must be held for three seconds, so a child does not open it by accident. */
export function ParentGate({ onOpen }: { onOpen: () => void }) {
  const strings = useStrings();
  const [isHolding, setIsHolding] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const holdTimer = useRef<number | undefined>(undefined);
  const hintTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(holdTimer.current);
      window.clearTimeout(hintTimer.current);
    },
    [],
  );

  const start = () => {
    if (holdTimer.current !== undefined) return;
    setIsHolding(true);
    setShowHint(true);
    window.clearTimeout(hintTimer.current);
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = undefined;
      setIsHolding(false);
      setShowHint(false);
      onOpen();
    }, HOLD_MS);
  };

  const stop = () => {
    if (holdTimer.current === undefined) return;
    window.clearTimeout(holdTimer.current);
    holdTimer.current = undefined;
    setIsHolding(false);
    hintTimer.current = window.setTimeout(() => setShowHint(false), HINT_MS);
  };

  const isHoldKey = (key: string) => key === 'Enter' || key === ' ';

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={strings.parents.open}
        onPointerDown={(event) => {
          // Keeps the hold going if the finger slides a little.
          event.currentTarget.setPointerCapture(event.pointerId);
          start();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onKeyDown={(event) => isHoldKey(event.key) && start()}
        onKeyUp={(event) => isHoldKey(event.key) && stop()}
        onBlur={stop}
        className="gate relative grid size-12 place-items-center rounded-full bg-white/90 text-slate-600 shadow-md"
      >
        <GearIcon />
        <svg viewBox="0 0 48 48" aria-hidden className="absolute inset-0 -rotate-90">
          <circle
            cx="24"
            cy="24"
            r="21.5"
            pathLength="1"
            className={isHolding ? 'hold-ring holding' : 'hold-ring'}
            style={{ transitionDuration: isHolding ? `${HOLD_MS}ms` : '200ms' }}
          />
        </svg>
      </button>
      {showHint && (
        <p role="status" className="absolute top-14 right-0 w-44 rounded-xl bg-slate-800 px-3 py-2 text-sm font-semibold text-white">
          {strings.parents.holdHint}
        </p>
      )}
    </div>
  );
}
