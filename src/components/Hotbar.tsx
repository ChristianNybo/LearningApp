import { blockIcon } from '../blocks/faces';
import { useStrings } from '../i18n';
import { useGameStore } from '../state/gameStore';
import { BLOCK_TYPES } from '../types';

export function Hotbar() {
  const strings = useStrings();
  const selected = useGameStore((state) => state.selectedBlock);
  const mode = useGameStore((state) => state.mode);
  const selectBlock = useGameStore((state) => state.selectBlock);

  return (
    <div
      role="group"
      aria-label={strings.chooseBlock}
      className={`flex w-full max-w-96 gap-1 rounded-2xl bg-white/90 p-1 shadow-md ${mode === 'break' ? 'opacity-70' : ''}`}
    >
      {BLOCK_TYPES.map((type) => {
        const isSelected = mode === 'build' && selected === type;
        return (
          <button
            key={type}
            type="button"
            aria-label={strings.blocks[type]}
            aria-pressed={isSelected}
            onClick={() => selectBlock(type)}
            className={`grid h-14 min-w-12 flex-1 place-items-center rounded-xl border-4 ${isSelected ? 'border-green-700 bg-green-100' : 'border-transparent'}`}
          >
            <img src={blockIcon(type)} alt="" draggable={false} className="size-10" />
          </button>
        );
      })}
    </div>
  );
}
