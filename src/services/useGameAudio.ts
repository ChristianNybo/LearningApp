import { useEffect } from 'react';
import { getStrings } from '../i18n';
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
      if (now.blocks !== before.blocks && now.builds === before.builds) {
        if (Object.keys(now.blocks).length >= Object.keys(before.blocks).length) sfx.place();
        else sfx.break();
      }
      const justRanOut = !now.settings.creativeMode && now.blocks !== before.blocks && now.builds === before.builds && now.inventory === 0 && before.inventory > 0;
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
    return () => {
      window.removeEventListener('click', unlockSpeech, { capture: true });
      window.removeEventListener('pointerup', unlockSfx);
      document.removeEventListener('visibilitychange', onHide);
      unsubscribe();
      unsubscribeView();
    };
  }, []);
}
