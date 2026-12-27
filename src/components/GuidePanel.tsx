import { useEffect, useState } from 'react';
import { buildPicture } from '../blocks/buildPicture';
import { GUIDE_SHELVES, GUIDES, SHELF_IDS, sizeOf, type GuideShelf } from '../blocks/guides';
import { useStrings } from '../i18n';
import { speech } from '../services/speech';
import { useGameStore } from '../state/gameStore';
import { useViewStore } from '../state/viewStore';
import { BlockIcon } from './icons';
import { Panel } from './Panel';

const TAB_PICTURES = { builds: 'house', dinosaurs: 'trex', dragons: 'firedragon', zoo: 'zoogate' } as const;

/** Models to choose from, with the number of blocks that each one takes. */
export function GuidePanel({ onClose }: { onClose: () => void }) {
  const strings = useStrings();
  const startGuide = useGameStore((state) => state.startGuide);
  const [shelf, setShelf] = useState<GuideShelf>('builds');
  const requestHome = useViewStore((state) => state.requestHome);
  useEffect(() => {
    void speech.speak(strings.guide.spoken, strings.locale);
  }, [strings]);

  return (
    <Panel title={strings.guide.title} closeLabel={strings.close} onClose={onClose}>
      <div className="flex shrink-0 gap-2">
        {SHELF_IDS.map((id) => (
          <button
            key={id}
            type="button"
            data-shelf={id}
            aria-pressed={id === shelf}
            onClick={() => setShelf(id)}
            className={`min-w-0 flex-1 overflow-hidden rounded-xl border-4 pb-0.5 text-sm font-extrabold ${id === shelf ? 'border-green-700 bg-green-100' : 'border-slate-200 bg-slate-100'}`}
          >
            <img src={buildPicture(GUIDES[TAB_PICTURES[id]])} alt="" draggable={false} className="h-12 w-full object-cover" />
            {strings.guide.shelves[id]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {GUIDE_SHELVES[shelf].map((id) => (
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
            className="relative overflow-hidden rounded-2xl border-4 border-slate-200 active:scale-95"
          >
            <img src={buildPicture(GUIDES[id])} alt="" draggable={false} className="block aspect-4/3 w-full" />
            <span className="absolute bottom-9 left-1.5 flex items-center gap-0.5 rounded-full bg-white/90 pr-2 pl-1 font-extrabold text-amber-700">
              <BlockIcon />
              {sizeOf(id)}
            </span>
            <span className="block px-1 py-1 text-lg leading-tight font-extrabold">{strings.guide.names[id]}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}
