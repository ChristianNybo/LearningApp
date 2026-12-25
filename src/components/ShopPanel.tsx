import { useCallback, useEffect, useState } from 'react';
import { PACKS, SHELVES, type Pack } from '../blocks/catalog';
import { blockIcon } from '../blocks/faces';
import { useStrings } from '../i18n';
import { sfx } from '../services/sfx';
import { speech } from '../services/speech';
import { useGameStore } from '../state/gameStore';
import { BlockIcon, CheckIcon, CloseIcon, PlusIcon } from './icons';
import { Panel } from './Panel';

interface Props {
  onClose: () => void;
  /** Goes to a question round, for a child who cannot afford a pack yet. */
  onEarn: () => void;
}

/** The buttons open below the pack, which may be past the edge of the scrolling list. */
const scrollIntoSight = (element: HTMLElement | null) =>
  element?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

/** Block packs, paid for with earned blocks. Buying takes two taps, and everything is spoken. */
export function ShopPanel({ onClose, onEarn }: Props) {
  const strings = useStrings();
  const { shop } = strings;
  const inventory = useGameStore((state) => state.inventory);
  const ownedPacks = useGameStore((state) => state.ownedPacks);
  const isCreative = useGameStore((state) => state.settings.creativeMode);
  const buyPack = useGameStore((state) => state.buyPack);
  const selectBlock = useGameStore((state) => state.selectBlock);
  const [chosen, setChosen] = useState<Pack['id'] | null>(null);

  const say = useCallback((text: string) => void speech.speak(text, strings.locale), [strings]);
  useEffect(() => {
    say(shop.spoken);
    return () => speech.cancel();
  }, [say, shop]);

  const choose = ({ id, price, blocks }: Pack, isUsable: boolean) => {
    if (isUsable) {
      selectBlock(blocks[0]!);
      onClose();
      return;
    }
    setChosen(id);
    const name = shop.packs[id];
    say(inventory >= price ? shop.offer(name, price) : shop.missing(name, price - inventory));
  };

  const buy = ({ id }: Pack) => {
    if (!buyPack(id)) return;
    setChosen(null);
    sfx.celebrate();
    say(shop.bought(shop.several[id] ?? shop.packs[id]));
  };

  const card = (pack: Pack) => {
    const { id, price, blocks } = pack;
    const name = shop.packs[id];
    const isUsable = isCreative || ownedPacks.includes(id);
    const canAfford = inventory >= price;
    const isSingle = blocks.length === 1;
    return (
      <div
        key={id}
        className={`flex flex-col gap-2 rounded-2xl border-4 p-2 ${isUsable ? 'border-green-600 bg-green-50' : chosen === id ? 'border-amber-400 bg-amber-50' : 'border-slate-200'}`}
      >
        <button
          type="button"
          aria-label={isUsable ? shop.owned(name) : shop.price(name, price)}
          onClick={() => choose(pack, isUsable)}
          className="flex flex-col gap-2"
        >
          <span className={`flex w-full items-center justify-between px-1 ${isSingle ? 'flex-col gap-1' : ''}`}>
            <span className="text-lg font-extrabold">{name}</span>
            {isUsable ? (
              <span className="grid size-8 place-items-center rounded-full bg-green-700 text-white">
                <CheckIcon />
              </span>
            ) : (
              <span
                className={`flex h-8 items-center gap-1 rounded-full px-2.5 font-extrabold tabular-nums [&_svg]:size-5 ${canAfford ? 'bg-amber-300 text-amber-950' : 'bg-slate-200 text-slate-600'}`}
              >
                <BlockIcon />
                {price}
              </span>
            )}
          </span>
          <span className={`grid w-full gap-1 ${isSingle ? '' : 'grid-cols-4'}`}>
            {blocks.map((type) => (
              <img key={type} src={blockIcon(type)} alt="" draggable={false} className={`mx-auto w-full ${isSingle ? 'max-w-20' : 'max-w-16'}`} />
            ))}
          </span>
          {!isUsable && !canAfford && (
            // Shows how close the child is to affording the pack.
            <span className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <span
                className="block h-full rounded-full bg-amber-400"
                style={{ width: `${(inventory / price) * 100}%` }}
              />
            </span>
          )}
        </button>
        {chosen === id && !isUsable && (
          <div ref={scrollIntoSight} className="flex gap-2">
            <button
              type="button"
              aria-label={shop.no}
              onClick={() => setChosen(null)}
              className={`grid h-12 shrink-0 place-items-center rounded-xl bg-slate-200 text-slate-600 ${isSingle ? 'w-11' : 'w-14'}`}
            >
              <CloseIcon />
            </button>
            {canAfford ? (
              <button
                type="button"
                onClick={() => buy(pack)}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-green-700 text-xl font-extrabold text-white active:scale-95"
              >
                {!isSingle && <CheckIcon />}
                {shop.buy}
              </button>
            ) : (
              <button
                type="button"
                aria-label={strings.earnLabel}
                onClick={onEarn}
                className="beckon flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-300 text-xl font-extrabold text-amber-950"
              >
                {!isSingle && <PlusIcon />}
                {strings.earn}
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <Panel
      title={shop.title}
      closeLabel={strings.close}
      onClose={onClose}
      aside={
        !isCreative && (
          <span className="flex items-center gap-1.5 text-xl font-extrabold text-amber-700 tabular-nums">
            <BlockIcon />
            {inventory}
          </span>
        )
      }
    >
      {SHELVES.map((shelf) => {
        const packs = PACKS.filter((pack) => pack.shelf === shelf);
        const singles = packs.filter(({ blocks }) => blocks.length === 1);
        const large = packs.filter(({ blocks }) => blocks.length > 1);
        return (
          <section key={shelf} className="flex flex-col gap-3">
            <h3 className="px-1 text-xl font-extrabold text-slate-600">{shop.shelves[shelf]}</h3>
            {large.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{large.map(card)}</div>}
            {singles.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{singles.map(card)}</div>}
          </section>
        );
      })}
    </Panel>
  );
}
