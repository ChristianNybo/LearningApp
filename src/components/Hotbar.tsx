import { useEffect, useMemo, useRef } from 'react';
import { blockGroups } from '../blocks/catalog';
import { blockIcon } from '../blocks/faces';
import { useStrings } from '../i18n';
import { useGameStore } from '../state/gameStore';
import type { BlockType } from '../types';
import { ShopIcon } from './icons';
import { ScrollRow } from './ScrollRow';

/** The blocks of one pack at a time, with a tab for each pack the child owns. */
export function Hotbar({ onOpenShop }: { onOpenShop: () => void }) {
  const strings = useStrings();
  const selected = useGameStore((state) => state.selectedBlock);
  const mode = useGameStore((state) => state.mode);
  const selectBlock = useGameStore((state) => state.selectBlock);
  const ownedPacks = useGameStore((state) => state.ownedPacks);
  const isCreative = useGameStore((state) => state.settings.creativeMode);
  const groups = useMemo(() => blockGroups(ownedPacks, isCreative), [ownedPacks, isCreative]);
  // The open tab is always the one with the chosen block, so the child sees what a tap will place.
  const open = groups.find(({ blocks }) => blocks.includes(selected)) ?? groups[0]!;

  const { packs, shelves } = strings.shop;
  const tabName = (id: (typeof groups)[number]['id']) => {
    if (id === 'starter') return strings.starterBlocks;
    return id === 'animals' || id === 'metals' ? shelves[id] : packs[id];
  };

  const lastUsed = useRef<Record<string, BlockType>>({});
  useEffect(() => {
    lastUsed.current[open.id] = selected;
  }, [open.id, selected]);

  return (
    <div className="flex w-full max-w-md min-w-0 flex-col gap-1 rounded-2xl bg-white/90 p-1 shadow-md lg:max-w-3xl">
      {groups.length > 1 && (
        <ScrollRow label={strings.choosePack} chosen={open.id} className="tabs rounded-xl bg-slate-200/80">
          {groups.map(({ id, icon, blocks }) => (
            <button
              key={id}
              type="button"
              data-item={id}
              aria-label={tabName(id)}
              aria-pressed={id === open.id}
              onClick={() => selectBlock(lastUsed.current[id] ?? blocks[0]!)}
              className={`grid h-11 min-w-12 flex-1 place-items-center rounded-xl border-b-4 ${id === open.id ? 'border-green-700 bg-white' : 'border-transparent'}`}
            >
              <img src={blockIcon(icon)} alt="" draggable={false} className="size-8 max-w-none" />
            </button>
          ))}
        </ScrollRow>
      )}
      <div className="flex min-w-0 gap-1">
        <ScrollRow
          key={open.id}
          label={strings.chooseBlock}
          chosen={selected}
          className={`hotbar flex-1 ${mode === 'break' ? 'opacity-70' : ''}`}
        >
          {open.blocks.map((type) => {
            const isSelected = mode === 'build' && selected === type;
            return (
              <button
                key={type}
                type="button"
                data-item={type}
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
        </ScrollRow>
        <button
          type="button"
          aria-label={strings.shop.title}
          onClick={onOpenShop}
          className="grid h-14 w-12 shrink-0 place-items-center rounded-xl bg-pink-700 text-white active:scale-95"
        >
          <ShopIcon />
        </button>
      </div>
    </div>
  );
}
