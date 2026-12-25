import { useEffect } from 'react';
import { buildPicture } from '../blocks/buildPicture';
import { useStrings } from '../i18n';
import { speech } from '../services/speech';
import { currentBuilds, MAX_BUILDS, useGameStore } from '../state/gameStore';
import { useViewStore } from '../state/viewStore';
import { PlusIcon, TownIcon } from './icons';
import { Panel } from './Panel';

/** Picture menu for opening another build or starting a new one. Nothing here can delete anything. */
export function BuildsPanel({ onClose }: { onClose: () => void }) {
  const strings = useStrings();
  const state = useGameStore();
  const requestHome = useViewStore((view) => view.requestHome);
  const setTown = useViewStore((view) => view.setTown);
  const builds = currentBuilds(state);
  const hasTown = builds.filter(({ blocks }) => Object.keys(blocks).length > 0).length > 1;

  const visitTown = () => {
    state.settleTown();
    setTown(true);
    onClose();
  };

  useEffect(() => {
    void speech.speak(strings.builds.spoken, strings.locale);
    return () => speech.cancel();
  }, [strings]);

  const go = (change: () => void) => {
    change();
    setTown(false);
    requestHome();
    onClose();
  };

  return (
    <Panel title={strings.builds.title} closeLabel={strings.close} onClose={onClose}>
      {hasTown && (
        <button
          type="button"
          onClick={visitTown}
          className="flex h-16 shrink-0 items-center justify-center gap-3 rounded-2xl bg-sky-700 text-2xl font-extrabold text-white active:scale-95"
        >
          <TownIcon />
          {strings.town.title}
        </button>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {builds.length < MAX_BUILDS && (
          <button
            type="button"
            aria-label={strings.builds.new}
            onClick={() => go(state.startNewBuild)}
            className="grid aspect-4/3 place-items-center rounded-2xl border-4 border-dashed border-amber-400 bg-amber-50 text-amber-700 active:scale-95"
          >
            <span className="flex flex-col items-center gap-1 text-lg font-extrabold [&_svg]:size-10">
              <PlusIcon />
              {strings.builds.newShort}
            </span>
          </button>
        )}
        {builds.map(({ id, blocks }) => {
          const isOpen = id === state.currentBuildId;
          return (
            <button
              key={id}
              type="button"
              aria-label={strings.builds.open(id)}
              aria-current={isOpen}
              onClick={() => go(() => state.openBuild(id))}
              className={`relative overflow-hidden rounded-2xl border-4 active:scale-95 ${isOpen ? 'border-green-700' : 'border-slate-200'}`}
            >
              <img src={buildPicture(blocks)} alt="" draggable={false} className="block aspect-4/3 w-full" />
              <span className="absolute bottom-1.5 left-1.5 grid size-8 place-items-center rounded-full bg-white/90 font-extrabold text-slate-700">
                {id}
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
