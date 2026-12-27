import { blockIcon } from '../blocks/faces';
import { ghostsOf, GUIDES, sizeOf, typesIn, type GuideId } from '../blocks/guides';
import { typeOf } from '../blocks/placed';
import { useStrings } from '../i18n';
import { useGameStore } from '../state/gameStore';
import { CheckIcon } from './icons';
import { ScrollRow } from './ScrollRow';

/** Takes the place of the block row while a model is being built: its blocks, and how many are missing. */
export function GuideBar({ guide }: { guide: GuideId }) {
  const strings = useStrings();
  const blocks = useGameStore((state) => state.blocks);
  const selected = useGameStore((state) => state.selectedBlock);
  const mode = useGameStore((state) => state.mode);
  const miss = useGameStore((state) => state.guideMiss);
  const selectBlock = useGameStore((state) => state.selectBlock);
  const missing = Object.values(ghostsOf(guide, blocks)).map(typeOf);
  const total = sizeOf(guide);
  const done = total - missing.length;

  return (
    <div className="flex w-full max-w-md min-w-0 flex-col gap-1.5 rounded-2xl bg-white/90 p-1.5 shadow-md lg:max-w-3xl">
      <div role="progressbar" aria-label={strings.guide.names[guide]} aria-valuemax={total} aria-valuenow={done} className="h-3 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-green-600 transition-[width]" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <ScrollRow label={strings.chooseBlock} chosen={miss?.type ?? selected} className={`hotbar ${mode === 'break' ? 'opacity-70' : ''}`}>
        {typesIn(GUIDES[guide]).map((type) => {
          const isSelected = mode === 'build' && selected === type;
          const left = missing.filter((other) => other === type).length;
          return (
            <button
              key={type}
              type="button"
              data-item={type}
              data-block={type}
              aria-label={strings.guide.left(strings.blocks[type], left)}
              aria-pressed={isSelected}
              onClick={() => selectBlock(type)}
              className={`flex h-14 min-w-20 flex-1 items-center justify-center gap-1 rounded-xl border-4 ${isSelected ? 'border-green-700 bg-green-100' : 'border-transparent'} ${miss?.type === type && !isSelected ? 'hint bg-amber-100' : ''} ${left === 0 ? 'opacity-50' : ''}`}
            >
              <img src={blockIcon(type)} alt="" draggable={false} className="size-9 max-w-none" />
              <span aria-hidden className="text-xl font-black text-slate-700 tabular-nums">
                {left === 0 ? <CheckIcon /> : left}
              </span>
            </button>
          );
        })}
      </ScrollRow>
    </div>
  );
}
