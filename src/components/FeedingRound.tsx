import { useCallback, useEffect, useRef, useState } from 'react';
import { FOODS } from '../blocks/food';
import { blockIcon } from '../blocks/faces';
import { useStrings } from '../i18n';
import { sfx } from '../services/sfx';
import { speech } from '../services/speech';
import { useGameStore } from '../state/gameStore';
import { herd } from '../state/herd';
import { FEED_REWARD, useHungerStore, type HungryAnimal } from '../state/hunger';
import { useViewStore } from '../state/viewStore';
import { BlockIcon, CloseIcon, SpeakerIcon } from './icons';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** The next piece waits for the number to be said, but not for a slow voice. */
const LONGEST_NUMBER_MS = 1300;

/** One tap gives one piece of food. Every number is shown and said on the way up. */
export function FeedingRound({ animal: { key, type, amount } }: { animal: HungryAnimal }) {
  const strings = useStrings();
  const addBlocks = useGameStore((state) => state.addBlocks);
  const [fed, setFed] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const isOpen = useRef(true);
  /** Taps not given yet. One can wait while a number is being said, so quick fingers skip no numbers. */
  const waiting = useRef(0);
  const isGiving = useRef(false);
  const given = useRef(0);
  const isDone = fed === amount;

  const say = useCallback((text: string) => speech.speak(text, strings.locale), [strings]);
  const close = useCallback(() => {
    useHungerStore.getState().close();
    if (given.current < amount) return;
    // The animal in the world hops for joy.
    herd.pause(key, performance.now());
    useViewStore.getState().greet(key, type, true);
  }, [amount, key, type]);

  useEffect(() => {
    isOpen.current = true;
    if (!dialog.current?.open) dialog.current?.showModal();
    void say(strings.hunger.wants(type, amount));
    return () => {
      isOpen.current = false;
      speech.cancel();
    };
  }, [amount, say, strings, type]);

  const give = async () => {
    if (given.current + waiting.current >= amount) return;
    waiting.current = Math.min(waiting.current + 1, isGiving.current ? 1 : Infinity);
    if (isGiving.current) return;
    isGiving.current = true;
    while (waiting.current > 0 && isOpen.current) {
      waiting.current--;
      const count = ++given.current;
      setFed(count);
      sfx.munch();
      const isLast = count === amount;
      if (isLast) {
        // Paid at once, so that closing early loses nothing.
        addBlocks(FEED_REWARD);
        useHungerStore.getState().finish(performance.now());
      }
      const said = say(`${count}.`);
      await Promise.all([isLast ? said : Promise.race([said, pause(LONGEST_NUMBER_MS)]), pause(350)]);
    }
    isGiving.current = false;
    if (given.current < amount || !isOpen.current) return;
    sfx.celebrate();
    await Promise.all([say(`${strings.hunger.thanks} ${strings.reward(FEED_REWARD)}`), pause(2600)]);
    if (isOpen.current) close();
  };

  return (
    <dialog ref={dialog} onClose={close} aria-label={strings.hunger.title} className="sheet">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label={strings.close}
          onClick={close}
          className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-600"
        >
          <CloseIcon />
        </button>
        {isDone && (
          <span className="drop flex items-center gap-1.5 text-3xl font-black text-green-700">
            +{FEED_REWARD}
            <BlockIcon />
          </span>
        )}
        <button
          type="button"
          aria-label={strings.listen}
          disabled={fed > 0}
          onClick={() => void say(strings.hunger.wants(type, amount))}
          className="glow grid size-14 place-items-center rounded-full bg-sky-600 text-white active:scale-95 disabled:invisible"
        >
          <SpeakerIcon />
        </button>
      </div>

      <div className="question">
        <div className="flex items-center justify-center gap-3">
          <img key={fed} src={blockIcon(type)} alt="" draggable={false} className={`size-36 ${isDone ? 'hop' : fed > 0 ? 'munch' : ''}`} />
          <span className="flex items-center gap-1 rounded-3xl bg-amber-50 px-4 py-2 text-5xl font-black text-amber-800">
            {FOODS[type]} {amount}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span
              key={fed}
              role="status"
              className={`grid h-20 w-24 shrink-0 place-items-center rounded-2xl text-6xl font-black tabular-nums ${fed > 0 ? 'count-up bg-green-700 text-white' : 'bg-slate-100 text-slate-400'}`}
            >
              {fed}
            </span>
            {/* One place for each piece, so that the child also sees how many are left. */}
            <span aria-hidden className={`grid flex-1 grid-cols-5 gap-1 ${amount > 10 ? 'text-base' : 'text-2xl'}`}>
              {Array.from({ length: amount }, (_, i) => (
                <span
                  key={i}
                  className={`grid place-items-center rounded-lg ${amount > 10 ? 'h-6' : 'h-9'} ${i < fed ? 'drop bg-green-100' : 'border-2 border-dashed border-slate-300'}`}
                >
                  {i < fed ? FOODS[type] : ''}
                </span>
              ))}
            </span>
          </div>
          <button
            type="button"
            aria-label={strings.hunger.give}
            disabled={isDone}
            onClick={() => void give()}
            className={`h-24 rounded-2xl border-b-8 border-amber-400 bg-amber-200 text-6xl active:translate-y-1 active:border-b-4 disabled:opacity-40 ${fed === 0 ? 'feed-first' : ''}`}
          >
            {FOODS[type]}
          </button>
        </div>
      </div>
    </dialog>
  );
}
