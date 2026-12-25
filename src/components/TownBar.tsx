import { useEffect, useState } from 'react';
import { useStrings } from '../i18n';
import { speech } from '../services/speech';
import { useViewStore } from '../state/viewStore';
import { BlockIcon, MoveIcon } from './icons';
import { TownPanel } from './TownPanel';

/** Replaces the building tools while the town is shown. */
export function TownBar() {
  const strings = useStrings();
  const setTown = useViewStore((state) => state.setTown);
  const [isMoving, setIsMoving] = useState(false);
  useEffect(() => {
    void speech.speak(strings.town.spoken, strings.locale);
    return () => speech.cancel();
  }, [strings]);

  const style = 'flex h-14 items-center gap-2 rounded-2xl px-4 text-lg font-extrabold shadow-md active:scale-95';
  return (
    <>
      <div className="flex gap-2">
        <button
          type="button"
          aria-label={strings.town.leave}
          onClick={() => setTown(false)}
          className={`${style} bg-green-700 text-white`}
        >
          <BlockIcon />
          {strings.build}
        </button>
        <button type="button" onClick={() => setIsMoving(true)} className={`${style} bg-white/90 text-slate-700`}>
          <MoveIcon />
          {strings.town.move}
        </button>
      </div>
      {isMoving && <TownPanel onClose={() => setIsMoving(false)} />}
    </>
  );
}
