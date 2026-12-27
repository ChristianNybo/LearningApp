import { useEffect } from 'react';
import { buildPicture } from '../blocks/buildPicture';
import { GUIDE_IDS, GUIDES, sizeOf } from '../blocks/guides';
import { useStrings } from '../i18n';
import { speech } from '../services/speech';
import { useGameStore } from '../state/gameStore';
import { useViewStore } from '../state/viewStore';
import { BlockIcon } from './icons';
import { Panel } from './Panel';

/** Models to choose from, with the number of blocks that each one takes. */
export function GuidePanel({ onClose }: { onClose: () => void }) {
  const strings = useStrings();
  const startGuide = useGameStore((state) => state.startGuide);
  const requestHome = useViewStore((state) => state.requestHome);
  useEffect(() => {
    void speech.speak(strings.guide.spoken, strings.locale);
  }, [strings]);

  return (
    <Panel title={strings.guide.title} closeLabel={strings.close} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {GUIDE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-label={strings.guide.offer(strings.guide.names[id], sizeOf(id))}
            onClick={() => {
              startGuide(id);
              requestHome();
              onClose();
              void speech.speak(strings.guide.start, strings.locale);
            }}
            className="overflow-hidden rounded-2xl border-4 border-slate-200 active:scale-95"
          >
            <img src={buildPicture(GUIDES[id])} alt="" draggable={false} className="block aspect-4/3 w-full" />
            <span className="flex items-center justify-between px-2 py-1 text-lg font-extrabold">
              {strings.guide.names[id]}
              <span className="flex items-center gap-0.5 text-amber-700">
                <BlockIcon />
                {sizeOf(id)}
              </span>
            </span>
          </button>
        ))}
      </div>
    </Panel>
  );
}
