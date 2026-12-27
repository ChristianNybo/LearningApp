import { useCallback, useEffect, useRef, useState } from 'react';
import { STARTER_BLOCKS } from '../blocks/catalog';
import { blockIcon } from '../blocks/faces';
import { DINOSAURS } from '../blocks/dinosaurs';
import { questionText } from '../engine/questionText';
import { createRound, createSpellingRound, REWARD_BLOCKS } from '../engine/round';
import { useStrings } from '../i18n';
import { sfx } from '../services/sfx';
import { speech } from '../services/speech';
import { EGG_QUESTIONS, useEggStore, type Egg } from '../state/eggs';
import { useGameStore } from '../state/gameStore';
import { MATH_KINDS, type Challenge, type MathChallenge } from '../types';
import { CloseIcon, SpeakerIcon } from './icons';
import { MathQuestion } from './MathQuestion';
import { SpellingQuestion } from './SpellingQuestion';

/** Remembered between rounds, so the next ones ask something new. Newest last. */
let recent: Challenge[] = [];
const REMEMBERED = 8;

const isMath = (challenge: Challenge): challenge is MathChallenge =>
  (MATH_KINDS as readonly string[]).includes(challenge.kind);

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const pickOne = (items: string[]) => items[Math.floor(Math.random() * items.length)]!;

interface Props {
  onClose: () => void;
  /** An egg hatches after some spelling questions. Without one, the round earns blocks. */
  egg?: Egg;
}

export function LearningRound({ onClose, egg }: Props) {
  const strings = useStrings();
  const addBlocks = useGameStore((state) => state.addBlocks);
  const [before] = useState(() => (egg ? Math.min(useEggStore.getState().solved[egg.type] ?? 0, EGG_QUESTIONS - 1) : 0));
  const [round] = useState(() => {
    const { settings } = useGameStore.getState();
    return egg ? createSpellingRound(EGG_QUESTIONS - before, settings, strings, recent) : createRound(settings, strings, recent);
  });
  const total = before + round.length;
  const baby = egg && DINOSAURS[egg.type].baby;
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const isOpen = useRef(true);
  const challenge = round[index];
  /** The letter of a finished word that is being said right now. */
  const [reading, setReading] = useState<number | null>(null);

  const say = useCallback((text: string) => speech.speak(text, strings.locale), [strings]);

  useEffect(() => {
    isOpen.current = true;
    recent = [...recent.filter((old) => !round.includes(old)), ...round].slice(-REMEMBERED);
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => {
      isOpen.current = false;
      speech.cancel();
    };
  }, [round]);

  useEffect(() => {
    if (challenge) {
      void say(questionText(challenge, strings));
      return;
    }
    sfx.celebrate();
    let isCurrent = true;
    void Promise.all([say(baby ? `${strings.egg.hatched} ${strings.animalName(strings.blocks[baby])}` : strings.reward(REWARD_BLOCKS)), pause(2600)]).then(() => isCurrent && onClose());
    return () => {
      isCurrent = false;
    };
  }, [baby, challenge, onClose, say, strings]);

  /** Whatever was tapped is said first, so the child learns the letter or number either way. */
  const onWrong = useCallback(
    (spoken?: string) => {
      sfx.retry();
      const retry = pickOne(strings.retry);
      void say(spoken ? `${spoken}. ${retry}` : retry);
    },
    [say, strings],
  );

  const onSolved = useCallback(
    async (spoken?: string, letters?: string[]) => {
      sfx.correct();
      // Paid at once, so that closing early loses nothing.
      const isLast = index === round.length - 1;
      if (egg) {
        useEggStore.getState().solve(egg.type);
        if (isLast) useGameStore.getState().hatchEgg(egg.key);
      } else if (isLast) addBlocks(REWARD_BLOCKS);
      if (letters) {
        // First the letter that was tapped, then the whole word letter by letter.
        await say(letters.at(-1)!);
        await pause(350);
        for (const [i, letter] of letters.entries()) {
          if (!isOpen.current) return;
          setReading(i);
          await Promise.all([say(letter), pause(500)]);
        }
        setReading(null);
        if (!isOpen.current) return;
      }
      const praise = pickOne(strings.praise);
      await Promise.all([say(spoken ? `${spoken}! ${praise}` : praise), pause(1300)]);
      if (!isOpen.current) return;
      setIndex(index + 1);
    },
    [addBlocks, egg, index, round.length, say, strings],
  );

  return (
    <dialog ref={dialog} onCancel={onClose} onClose={onClose} aria-label={egg ? strings.egg.help(strings.blocks[DINOSAURS[egg.type].egg]) : strings.earnLabel} className="sheet">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label={strings.close}
          onClick={onClose}
          className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-600"
        >
          <CloseIcon />
        </button>
        {egg && challenge && <img key={index} src={blockIcon(DINOSAURS[egg.type].egg)} alt="" className="egg-wobble -mr-2 size-12" />}
        <div
          role="img"
          aria-label={strings.progress(Math.min(before + index + 1, total), total)}
          className="flex gap-2"
        >
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`h-4 rounded-full ${i < before + index ? 'w-4 bg-green-600' : i === before + index ? 'w-8 bg-amber-400' : 'w-4 bg-slate-200'}`}
            />
          ))}
        </div>
        <button
          type="button"
          aria-label={strings.listen}
          disabled={!challenge}
          onClick={() => challenge && void say(questionText(challenge, strings))}
          className="glow grid size-14 place-items-center rounded-full bg-sky-600 text-white active:scale-95 disabled:invisible"
        >
          <SpeakerIcon />
        </button>
      </div>

      {challenge &&
        (isMath(challenge) ? (
          <MathQuestion key={challenge.id} challenge={challenge} onWrong={onWrong} onSolved={onSolved} onSay={say} />
        ) : (
          <SpellingQuestion key={challenge.id} challenge={challenge} reading={reading} onWrong={onWrong} onSolved={onSolved} onSay={say} />
        ))}
      {!challenge && baby && (
        <button type="button" onClick={onClose} className="reward">
          <img src={blockIcon(baby)} alt="" className="drop size-44" />
          <span className="text-3xl font-black text-green-700">{strings.blocks[baby]}</span>
          <span className="rounded-2xl bg-green-700 px-8 py-3 text-2xl font-extrabold text-white">{strings.build}!</span>
        </button>
      )}
      {!challenge && !baby && (
        <button type="button" onClick={onClose} className="reward">
          <span className="text-7xl font-black text-green-700">+{REWARD_BLOCKS}</span>
          <span className="grid grid-cols-4 gap-2">
            {Array.from({ length: REWARD_BLOCKS }, (_, i) => (
              <img
                key={i}
                src={blockIcon(STARTER_BLOCKS[i % STARTER_BLOCKS.length]!)}
                alt=""
                className="drop size-14"
                style={{ animationDelay: `${i * 90}ms` }}
              />
            ))}
          </span>
          <span className="rounded-2xl bg-green-700 px-8 py-3 text-2xl font-extrabold text-white">{strings.build}!</span>
        </button>
      )}
    </dialog>
  );
}
