import { useStrings } from '../i18n';
import { useGameStore } from '../state/gameStore';
import type { InteractionMode } from '../types';
import { BlockIcon, PickaxeIcon } from './icons';

const MODES: { mode: InteractionMode; Icon: () => React.JSX.Element; active: string }[] = [
  { mode: 'build', Icon: BlockIcon, active: 'bg-green-700 text-white' },
  { mode: 'break', Icon: PickaxeIcon, active: 'bg-orange-700 text-white' },
];

export function ModeToggle() {
  const strings = useStrings();
  const current = useGameStore((state) => state.mode);
  const setMode = useGameStore((state) => state.setMode);

  return (
    <div role="group" aria-label={strings.mode} className="flex gap-1 rounded-2xl bg-white/90 p-1 shadow-md">
      {MODES.map(({ mode, Icon, active }) => (
        <button
          key={mode}
          type="button"
          aria-pressed={current === mode}
          onClick={() => setMode(mode)}
          className={`flex h-12 min-w-24 landscape:max-[760px]:min-w-12 items-center justify-center gap-1.5 rounded-xl px-3 text-lg font-bold ${current === mode ? active : 'text-slate-600'}`}
        >
          <Icon />
          <span className="landscape:max-[760px]:sr-only">{strings[mode]}</span>
        </button>
      ))}
    </div>
  );
}
