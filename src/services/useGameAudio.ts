import { useEffect } from 'react';
import { getStrings } from '../i18n';
import { useEggStore } from '../state/eggs';
import { useGameStore } from '../state/gameStore';
import { useViewStore } from '../state/viewStore';
import { sfx, unlockSfx } from './sfx';
import { speech } from './speech';

/** Unlocks sound on the first tap and reacts to building, so the 3D scene needs no audio code. */
export function useGameAudio() {
  useEffect(() => {
    const unlockSpeech = () => speech.unlock();
    window.addEventListener('click', unlockSpeech, { once: true, capture: true });
    // Phones suspend sound when the app goes to the background, so check on every touch.
    window.addEventListener('pointerup', unlockSfx);
    const onHide = () => document.hidden && speech.cancel();
    document.addEventListener('visibilitychange', onHide);

    const unsubscribe = useGameStore.subscribe((now, before) => {
      const isEdit = now.lastEdit !== before.lastEdit;
      if (isEdit) {
        if (now.lastEdit?.isRemoval) sfx.break();
        else sfx.place();
      }
      const justRanOut = !now.settings.creativeMode && isEdit && now.inventory === 0 && before.inventory > 0;
      const { guideDone, guideMiss } = now;
      if (guideDone && guideDone !== before.guideDone) {
        const { guide, locale } = getStrings();
        sfx.celebrate();
        void speech.speak(guide.done(guide.built[guideDone.guide]), locale);
        return;
      }
      if (guideMiss && guideMiss !== before.guideMiss) {
        const { guide, blocks, locale } = getStrings();
        sfx.retry();
        void speech.speak(guideMiss.type ? guide.miss(blocks[guideMiss.type]) : guide.where, locale);
      }
      if (justRanOut || now.emptyPoolNudges !== before.emptyPoolNudges) {
        const strings = getStrings();
        void speech.speak(strings.outOfBlocks, strings.locale);
      }
    });
    const unsubscribeView = useViewStore.subscribe((now, before) => {
      if (!now.greeted || now.greeted === before.greeted || now.greeted.isSilent) return;
      const strings = getStrings();
      void speech.speak(strings.animalName(strings.blocks[now.greeted.type]), strings.locale);
    });
    const unsubscribeEggs = useEggStore.subscribe((now, before) => {
      if (!now.laid || now.laid === before.laid) return;
      const { egg, locale } = getStrings();
      sfx.lay();
      void speech.speak(egg.laid(now.laid.type), locale);
    });
    return () => {
      window.removeEventListener('click', unlockSpeech, { capture: true });
      window.removeEventListener('pointerup', unlockSfx);
      document.removeEventListener('visibilitychange', onHide);
      unsubscribe();
      unsubscribeView();
      unsubscribeEggs();
    };
  }, []);
}
