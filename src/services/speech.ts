import type { LocaleCode } from '../types';
import { sentencesOf } from '../voice/sentences';
import { createRecordedSpeech } from './recordedSpeech';

export interface SpeechService {
  /** Must run inside a tap, because mobile browsers keep speech silent until then. */
  unlock(): void;
  /** Replaces anything being spoken. Resolves when the speech ends, is replaced or fails. */
  speak(text: string, locale: LocaleCode): Promise<void>;
  cancel(): void;
}

const RATE = 0.88;

/** "7." is read as "seventh" in Danish and German. */
const asNumbers = (text: string) => text.replace(/(\d)\.(?=\s|$)/g, '$1!');

function createWebSpeech(): SpeechService {
  const synth = window.speechSynthesis;
  let voices = synth.getVoices();
  synth.addEventListener?.('voiceschanged', () => {
    voices = synth.getVoices();
  });
  let finishCurrent = () => {};

  const findVoice = (locale: LocaleCode) => {
    // iPhones list many joke voices for English and German. Without a choice, the phone uses its normal one.
    if (locale !== 'da-DK' && voices.some((voice) => voice.lang.replace('_', '-') === locale)) return null;
    // Some Android browsers report "da_DK".
    const matches = voices.filter((voice) => voice.lang.replace('_', '-').startsWith(locale.slice(0, 2)));
    return matches.find((voice) => voice.localService) ?? matches[0] ?? null;
  };

  return {
    unlock() {
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      synth.speak(silent);
    },
    speak(text, locale) {
      finishCurrent();
      synth.cancel();
      return new Promise((resolve) => {
        const utterance = new SpeechSynthesisUtterance(asNumbers(text));
        utterance.lang = locale;
        utterance.voice = findVoice(locale);
        utterance.rate = RATE;
        // Some browsers never report the end, so do not wait for it forever.
        const timeout = window.setTimeout(resolve, 1500 + text.length * 110);
        const finish = () => {
          window.clearTimeout(timeout);
          // Holding on to the utterance until now also stops Safari from dropping it early.
          utterance.onend = utterance.onerror = null;
          resolve();
        };
        finishCurrent = finish;
        utterance.onend = finish;
        utterance.onerror = finish;
        synth.speak(utterance);
      });
    },
    cancel() {
      finishCurrent();
      synth.cancel();
    },
  };
}

const silentSpeech: SpeechService = { unlock() {}, speak: () => Promise.resolve(), cancel() {} };

/** Neighbouring sentences that the same voice can say. */
function inParts(text: string, isRecorded: (sentence: string) => boolean) {
  const parts: { isRecorded: boolean; words: string }[] = [];
  for (const sentence of sentencesOf(text)) {
    const last = parts.at(-1);
    if (last?.isRecorded === isRecorded(sentence)) last.words += ` ${sentence}`;
    else parts.push({ isRecorded: isRecorded(sentence), words: sentence });
  }
  return parts;
}

/** Recorded clips, with the phone's own voice for letters and anything else that has not been recorded. */
function createSpeech(): SpeechService {
  const phone = 'speechSynthesis' in window ? createWebSpeech() : silentSpeech;
  const recorded = createRecordedSpeech();
  let turn = 0;
  const cancel = () => {
    turn++;
    recorded.cancel();
    phone.cancel();
  };
  return {
    unlock: phone.unlock,
    cancel,
    async speak(text, locale) {
      cancel();
      const mine = turn;
      const isReady = await recorded.isReady(locale);
      if (mine !== turn) return;
      if (!isReady) return phone.speak(text, locale);
      for (const { isRecorded, words } of inParts(text, recorded.has)) {
        const isDone = isRecorded && (await recorded.speak(words, locale));
        if (mine !== turn) return;
        if (!isDone) await phone.speak(words, locale);
        if (mine !== turn) return;
      }
    },
  };
}

export const speech: SpeechService = createSpeech();
