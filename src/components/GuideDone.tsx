import { useEffect, useState } from 'react';
import { buildPicture } from '../blocks/buildPicture';
import { GUIDES } from '../blocks/guides';
import { useStrings } from '../i18n';
import { useGameStore } from '../state/gameStore';

const SHOWN_MS = 4500;

/** Celebrates a finished model for a moment. Taps go through it, so building can go on. */
export function GuideDone() {
  const strings = useStrings();
  const done = useGameStore((state) => state.guideDone);
  const [hidden, setHidden] = useState(done);
  useEffect(() => {
    const timer = window.setTimeout(() => setHidden(done), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [done]);
  if (!done || done === hidden) return null;
  return (
    <div role="status" className="guide-done drop pointer-events-none absolute inset-x-0 mx-auto flex w-fit flex-col items-center rounded-3xl bg-white/95 p-3 shadow-xl">
      <img src={buildPicture(GUIDES[done.guide])} alt="" className="w-44 rounded-2xl" />
      <span className="pt-2 text-3xl font-black text-green-700">{strings.guide.cheer}</span>
    </div>
  );
}
