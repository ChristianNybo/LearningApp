import { useEffect, useState } from 'react';
import { mapPicture } from '../blocks/mapPicture';
import { useStrings } from '../i18n';
import { speech } from '../services/speech';
import { currentBuilds, useGameStore } from '../state/gameStore';
import { rowOf, TOWN_COLUMNS, TOWN_ROWS } from '../state/town';
import { Panel } from './Panel';

/** The town from above. Tapping a build and then another plot makes them change places. */
export function TownPanel({ onClose }: { onClose: () => void }) {
  const strings = useStrings();
  const state = useGameStore();
  const builds = currentBuilds(state);
  const [chosen, setChosen] = useState<number | null>(null);
  const lastUsed = state.town.findLastIndex((id) => id !== null);
  // One extra row, so there is always room to move outwards.
  const rows = Math.min(TOWN_ROWS, rowOf(Math.max(0, lastUsed)) + 2);

  useEffect(() => {
    void speech.speak(strings.town.moveSpoken, strings.locale);
    return () => speech.cancel();
  }, [strings]);

  const tap = (plot: number) => {
    if (chosen === null) {
      if (state.town[plot] != null) setChosen(plot);
      return;
    }
    state.swapPlots(chosen, plot);
    setChosen(null);
  };

  return (
    <Panel title={strings.town.move} closeLabel={strings.town.close} onClose={onClose}>
      <div
        className="mx-auto grid w-full max-w-sm shrink-0 overflow-hidden rounded-xl"
        style={{ gridTemplateColumns: `repeat(${TOWN_COLUMNS}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: rows * TOWN_COLUMNS }, (_, plot) => {
          const build = builds.find(({ id }) => id === state.town[plot]);
          return (
            <button
              key={plot}
              type="button"
              aria-label={build ? strings.builds.open(build.id) : strings.town.emptyPlot}
              aria-pressed={chosen === plot}
              onClick={() => tap(plot)}
              className={`relative aspect-square ${build ? '' : `border-2 border-dashed border-white/70 bg-lime-200 ${chosen === null ? '' : 'plot-free'}`}`}
            >
              {build && (
                <>
                  <img src={mapPicture(build.blocks)} alt="" draggable={false} className="block size-full" />
                  <span className="absolute bottom-1 left-1 grid size-6 place-items-center rounded-full bg-white/90 text-sm font-extrabold text-slate-700">
                    {build.id}
                  </span>
                </>
              )}
              {chosen === plot && <span className="absolute inset-0 border-6 border-amber-400 bg-amber-300/30" />}
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
