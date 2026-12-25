import clips from '../voice/da-DK.json';
import packUrl from '../voice/da-DK.bin?url';
import { clipKey, sentencesOf } from '../voice/sentences';
import type { LocaleCode } from '../types';
import { runningAudio } from './sfx';

/** Where each clip starts in the pack, and how many bytes it has. */
const INDEX = clips as unknown as Record<string, [start: number, size: number]>;
/** Silence between sentences, in seconds. */
const PAUSE = 0.16;

async function loadPack(): Promise<ArrayBuffer> {
  // The one-file build has the pack inside the page, where fetch may not be allowed to read it.
  if (packUrl.startsWith('data:')) {
    return Uint8Array.from(atob(packUrl.slice(packUrl.indexOf(',') + 1)), (char) => char.charCodeAt(0)).buffer;
  }
  const response = await fetch(packUrl);
  if (!response.ok) throw new Error(`Voice pack: ${response.status}`);
  return response.arrayBuffer();
}

/** One MP3 per sentence, all in one file. */
export function createRecordedSpeech() {
  let pack: ArrayBuffer | null = null;
  let isLoading = false;
  let playing: AudioBufferSourceNode[] = [];
  let finishCurrent = () => {};
  /** Goes up with every call, so that a slow start never talks over a newer one. */
  let turn = 0;

  const load = () => {
    if (pack || isLoading) return;
    isLoading = true;
    loadPack()
      .then((data) => (pack = data))
      .catch(() => {})
      .finally(() => (isLoading = false));
  };
  load();

  const cancel = () => {
    turn++;
    playing.forEach((source) => source.stop());
    playing = [];
    finishCurrent();
  };

  return {
    cancel,
    has: (sentence: string) => INDEX[clipKey(sentence)] !== undefined,
    /** False until the recordings have been downloaded and sound is allowed. */
    async isReady(locale: LocaleCode) {
      load();
      return locale === 'da-DK' && (await runningAudio()) !== null && pack !== null;
    },
    /** Resolves to false when it cannot say this, so that the phone's own voice can. */
    async speak(text: string, locale: LocaleCode): Promise<boolean> {
      cancel();
      const mine = turn;
      const entries = sentencesOf(text).map((sentence) => INDEX[clipKey(sentence)]);
      if (locale !== 'da-DK' || entries.some((entry) => !entry)) return false;
      // Try again if the first download failed.
      load();
      const audio = await runningAudio();
      if (mine !== turn) return true;
      if (!pack || !audio) return false;
      const data = pack;
      try {
        const buffers = await Promise.all(
          entries.map((entry) => audio.decodeAudioData(data.slice(entry![0], entry![0] + entry![1]))),
        );
        if (mine !== turn) return true;
        let at = audio.currentTime + 0.02;
        playing = buffers.map((buffer) => {
          const source = new AudioBufferSourceNode(audio, { buffer });
          source.connect(audio.destination);
          source.start(at);
          at += buffer.duration + PAUSE;
          return source;
        });
      } catch {
        return false;
      }
      await new Promise<void>((resolve) => {
        finishCurrent = resolve;
        const last = playing.at(-1);
        if (last) last.onended = () => resolve();
        // Audio time stands still if the phone interrupts the sound, so do not wait forever.
        window.setTimeout(resolve, playing.reduce((sum, { buffer }) => sum + buffer!.duration * 1000 + 400, 1000));
      });
      return true;
    },
  };
}
