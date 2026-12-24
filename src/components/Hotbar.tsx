import { useEffect, useMemo, useRef } from 'react';
import { availableBlocks } from '../blocks/catalog';
import { blockIcon } from '../blocks/faces';
import { useStrings } from '../i18n';
import { useGameStore } from '../state/gameStore';
import { ShopIcon } from './icons';

export function Hotbar({ onOpenShop }: { onOpenShop: () => void }) {
  const strings = useStrings();
  const selected = useGameStore((state) => state.selectedBlock);
  const mode = useGameStore((state) => state.mode);
  const selectBlock = useGameStore((state) => state.selectBlock);
  const ownedPacks = useGameStore((state) => state.ownedPacks);
  const isCreative = useGameStore((state) => state.settings.creativeMode);
  const types = useMemo(() => availableBlocks(ownedPacks, isCreative), [ownedPacks, isCreative]);
  const row = useRef<HTMLDivElement>(null);

  // Keep the chosen block in sight, for example right after buying a pack.
  useEffect(() => {
    const button = row.current?.querySelector<HTMLElement>(`[data-block="${selected}"]`);
    if (!row.current || !button) return;
    const { offsetLeft, offsetWidth } = button;
    const { scrollLeft, clientWidth } = row.current;
    if (offsetLeft < scrollLeft || offsetLeft + offsetWidth > scrollLeft + clientWidth) {
      row.current.scrollTo({ left: offsetLeft - (clientWidth - offsetWidth) / 2, behavior: 'smooth' });
    }
  }, [selected, types]);

  return (
    <div className="flex w-full max-w-md min-w-0 gap-1 rounded-2xl bg-white/90 p-1 shadow-md lg:max-w-3xl">
      <div
        ref={row}
        role="group"
        aria-label={strings.chooseBlock}
        // A mouse wheel only scrolls up and down, so turn that into sideways.
        onWheel={(event) => row.current?.scrollBy({ left: event.deltaY + event.deltaX })}
        className={`hotbar relative flex min-w-0 flex-1 gap-1 ${mode === 'break' ? 'opacity-70' : ''}`}
      >
        {types.map((type) => {
          const isSelected = mode === 'build' && selected === type;
          return (
            <button
              key={type}
              type="button"
              data-block={type}
              aria-label={strings.blocks[type]}
              aria-pressed={isSelected}
              onClick={() => selectBlock(type)}
              className={`grid h-14 min-w-11 flex-1 place-items-center rounded-xl border-4 ${isSelected ? 'border-green-700 bg-green-100' : 'border-transparent'}`}
            >
              <img src={blockIcon(type)} alt="" draggable={false} className="size-9 max-w-none" />
            </button>
          );
        })}
      </div>
      <button
        type="button"
        aria-label={strings.shop.title}
        onClick={onOpenShop}
        className="grid h-14 w-12 shrink-0 place-items-center rounded-xl bg-pink-700 text-white active:scale-95"
      >
        <ShopIcon />
      </button>
    </div>
  );
}
