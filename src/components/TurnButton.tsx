import { isTurnable } from '../blocks/catalog';
import { useStrings } from '../i18n';
import { turnableAt, useGameStore } from '../state/gameStore';
import { useWorld } from '../state/world';
import { TurnIcon } from './icons';

/** Turns the stairs, roof or animal that was just placed. Hidden while there is nothing to turn. */
export function TurnButton({ side }: { side: 'left' | 'right' }) {
  const strings = useStrings();
  const { blocks } = useWorld();
  const isUseful = useGameStore(
    ({ lastTurnable, mode, selectedBlock }) =>
      mode === 'build' && isTurnable(selectedBlock) && turnableAt(blocks, lastTurnable) !== undefined,
  );
  const turnLast = useGameStore((state) => state.turnLast);
  if (!isUseful) return null;
  return (
    <button
      type="button"
      onClick={turnLast}
      className={`turn-button corner-${side} flex h-14 items-center gap-1.5 rounded-2xl bg-purple-700 px-3 text-lg font-extrabold text-white shadow-md active:scale-95`}
    >
      <TurnIcon />
      {strings.turn}
    </button>
  );
}
