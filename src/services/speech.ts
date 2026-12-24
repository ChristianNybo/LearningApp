import type { LocaleCode } from '../types';

/** Swap the implementation for cloud speech or recorded clips without touching the UI. */
export interface SpeechService {
  /** Must run inside a tap, because mobile browsers keep speech silent until then. */
  unlock(): void;
  /** Replaces anything being spoken. Resolves when the speech ends, is replaced or fails. */
  speak(text: string, locale: LocaleCode): Promise<void>;
  cancel(): void;
}

const RATE = 0.88;

function createWebSpeech(): SpeechService {
  const synth = window.speechSynthesis;
  let voices = synth.getVoices();
  synth.addEventListener?.('voiceschanged', () => {
    voices = synth.getVoices();
  });
  let finishCurrent = () => {};

  const findVoice = (locale: LocaleCode) => {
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
        const utterance = new SpeechSynthesisUtterance(text);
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

export const speech: SpeechService = 'speechSynthesis' in window ? createWebSpeech() : silentSpeech;
