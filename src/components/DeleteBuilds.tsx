import { useState } from 'react';
import { buildPicture } from '../blocks/buildPicture';
import { useStrings } from '../i18n';
import { currentBuilds, useGameStore } from '../state/gameStore';
import { ConfirmBox } from './ConfirmBox';

/** Removing builds lives in the parent menu, out of the child's reach. */
export function DeleteBuilds() {
  const { parents: strings } = useStrings();
  const state = useGameStore();
  const [chosen, setChosen] = useState<number | null>(null);
  const builds = currentBuilds(state);
  if (builds.length < 2) return null;

  return (
    <div className="flex flex-col gap-2">
      <span className="font-semibold text-slate-600">{strings.deleteBuild}</span>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {builds.map(({ id, blocks }) => (
          <button
            key={id}
            type="button"
            aria-label={strings.deleteNumber(id)}
            aria-pressed={chosen === id}
            onClick={() => setChosen(id)}
            className={`relative w-24 shrink-0 overflow-hidden rounded-xl border-4 ${chosen === id ? 'border-orange-700' : 'border-slate-200'}`}
          >
            <img src={buildPicture(blocks)} alt="" draggable={false} className="block aspect-4/3 w-full" />
            <span className="absolute bottom-1 left-1 grid size-6 place-items-center rounded-full bg-white/90 text-sm font-extrabold text-slate-700">
              {id}
            </span>
          </button>
        ))}
      </div>
      {chosen !== null && (
        <ConfirmBox
          question={strings.deleteQuestion(chosen)}
          cancel={strings.keep}
          confirm={strings.confirmDelete}
          onCancel={() => setChosen(null)}
          onConfirm={() => {
            state.deleteBuild(chosen);
            setChosen(null);
          }}
        />
      )}
    </div>
  );
}
