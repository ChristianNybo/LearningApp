import { useStrings } from '../i18n';
import { useViewStore } from '../state/viewStore';
import { OverviewIcon, WalkerIcon } from './icons';

/** Switches between seeing the grid from above and walking around in it. */
export function WalkModeButton({ side }: { side: 'left' | 'right' }) {
  const strings = useStrings();
  const isWalkMode = useViewStore((state) => state.isWalkMode);
  const setWalkMode = useViewStore((state) => state.setWalkMode);
  return (
    <button
      type="button"
      aria-label={isWalkMode ? strings.leaveWalk : strings.enterWalk}
      onClick={() => setWalkMode(!isWalkMode)}
      className={`walk-mode corner-${side} flex h-14 items-center gap-1.5 rounded-2xl px-3 text-lg font-extrabold shadow-md active:scale-95 ${isWalkMode ? 'bg-sky-700 text-white' : 'bg-white/90 text-sky-800'}`}
    >
      {isWalkMode ? <OverviewIcon /> : <WalkerIcon />}
      {isWalkMode ? strings.overview : strings.walk}
    </button>
  );
}
