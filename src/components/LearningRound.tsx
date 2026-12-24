import { useCallback, useEffect, useRef, useState } from 'react';
import { STARTER_BLOCKS } from '../blocks/catalog';
import { blockIcon } from '../blocks/faces';
import { createRound, REWARD_BLOCKS } from '../engine/round';
import { useStrings, type Strings } from '../i18n';
import { sfx } from '../services/sfx';
import { speech } from '../services/speech';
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

function questionText(challenge: Challenge, strings: Strings): string {
  switch (challenge.kind) {
    case 'sum':
      return (challenge.operator === '+' ? strings.addition : strings.subtraction)(challenge.a, challenge.b);
    case 'missing-number':
      return strings.missingNumber(challenge.known, challenge.total);
    case 'sequence':
      return strings.sequence;
    case 'compare':
      return challenge.wantsMost ? strings.most : strings.fewest;
    case 'pattern':
      return strings.pattern;
    case 'find-letter':
      return strings.findLetter(challenge.answer.toLowerCase());
    case 'first-picture':
      return strings.firstPicture(challenge.letter.toLowerCase());
    case 'first-letter':
      return strings.firstLetter(challenge.word.text.toLowerCase());
    case 'full-word':
      return strings.spellWord(challenge.word.text.toLowerCase());
  }
}

export function LearningRound({ onClose }: { onClose: () => void }) {
  const strings = useStrings();
  const addBlocks = useGameStore((state) => state.addBlocks);
  const [round] = useState(() => createRound(useGameStore.getState().settings, strings, recent));
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const isOpen = useRef(true);
  const challenge = round[index];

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
    void Promise.all([say(strings.reward(REWARD_BLOCKS)), pause(2600)]).then(() => isCurrent && onClose());
    return () => {
      isCurrent = false;
    };
  }, [challenge, onClose, say, strings]);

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
    async (spoken?: string) => {
      sfx.correct();
      const praise = pickOne(strings.praise);
      await Promise.all([say(spoken ? `${spoken}! ${praise}` : praise), pause(1300)]);
      if (!isOpen.current) return;
      if (index === round.length - 1) addBlocks(REWARD_BLOCKS);
      setIndex(index + 1);
    },
    [addBlocks, index, round.length, say, strings],
  );

  return (
    <dialog ref={dialog} onCancel={onClose} onClose={onClose} aria-label={strings.earnLabel} className="sheet">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label={strings.close}
          onClick={onClose}
          className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-600"
        >
          <CloseIcon />
        </button>
        <div
          role="img"
          aria-label={strings.progress(Math.min(index + 1, round.length), round.length)}
          className="flex gap-2"
        >
          {round.map(({ id }, i) => (
            <span
              key={id}
              className={`h-4 rounded-full ${i < index ? 'w-4 bg-green-600' : i === index ? 'w-8 bg-amber-400' : 'w-4 bg-slate-200'}`}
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
          <SpellingQuestion key={challenge.id} challenge={challenge} onWrong={onWrong} onSolved={onSolved} onSay={say} />
        ))}
      {!challenge && (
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
