import { useId, useState } from 'react';
import { useStrings } from '../i18n';
import { useGameStore } from '../state/gameStore';
import { BackupSettings } from './BackupSettings';
import { ConfirmBox } from './ConfirmBox';
import { DeleteBuilds } from './DeleteBuilds';
import { Panel } from './Panel';

interface ChoiceProps<T> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Choice<T extends string | number | boolean>({ label, value, options, onChange }: ChoiceProps<T>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="font-semibold text-slate-600">
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="flex gap-1 rounded-xl bg-slate-100 p-1">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={`min-h-11 min-w-0 flex-1 rounded-lg px-1 text-sm leading-tight font-bold ${option.value === value ? 'bg-sky-700 text-white' : 'text-slate-600'}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ParentPanel({ onClose }: { onClose: () => void }) {
  const { parents: strings } = useStrings();
  const settings = useGameStore((state) => state.settings);
  const updateSettings = useGameStore((state) => state.updateSettings);
  const clearWorld = useGameStore((state) => state.clearWorld);
  const placed = useGameStore((state) => Object.keys(state.blocks).length);
  const [isConfirming, setIsConfirming] = useState(false);
  const { math, spelling, creativeMode, walkPad } = settings;

  return (
    <Panel
      title={strings.title}
      closeLabel={strings.close}
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="min-h-12 shrink-0 rounded-xl bg-green-700 text-lg font-extrabold text-white"
        >
          {strings.done}
        </button>
      }
    >
      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-extrabold">{strings.math}</h3>
        <Choice
          label={strings.maxNumber}
          value={math.maxNumber}
          options={([5, 10, 20] as const).map((value) => ({ value, label: String(value) }))}
          onChange={(maxNumber) => updateSettings({ math: { ...math, maxNumber } })}
        />
        <Choice
          label={strings.operations}
          value={math.allowSubtraction}
          options={[
            { value: false, label: strings.additionOnly },
            { value: true, label: strings.additionAndSubtraction },
          ]}
          onChange={(allowSubtraction) => updateSettings({ math: { ...math, allowSubtraction } })}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-extrabold">{strings.spelling}</h3>
        <Choice
          label={strings.wordLength}
          value={spelling.maxWordLength}
          options={[
            { value: 3, label: strings.shortWords },
            { value: 5, label: strings.longWords },
          ]}
          onChange={(maxWordLength) => updateSettings({ spelling: { ...spelling, maxWordLength } })}
        />
        <Choice
          label={strings.spellingMode}
          value={spelling.mode}
          options={[
            { value: 'missing-letter', label: strings.firstLetter },
            { value: 'full-word', label: strings.fullWord },
            { value: 'mixed', label: strings.mixed },
          ]}
          onChange={(mode) => updateSettings({ spelling: { ...spelling, mode } })}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-extrabold">{strings.controls}</h3>
        <Choice
          label={strings.walkPad}
          value={walkPad}
          options={(['left', 'right'] as const).map((value) => ({ value, label: strings[value] }))}
          onChange={(value) => updateSettings({ walkPad: value })}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-extrabold">{strings.building}</h3>
        <Choice
          label={strings.blockSupply}
          value={creativeMode}
          options={[
            { value: false, label: strings.earnBlocks },
            { value: true, label: strings.unlimited },
          ]}
          onChange={(value) => updateSettings({ creativeMode: value })}
        />
        {isConfirming ? (
          <ConfirmBox
            question={strings.clearQuestion(placed)}
            cancel={strings.keep}
            confirm={strings.confirmClear}
            onCancel={() => setIsConfirming(false)}
            onConfirm={() => {
              clearWorld();
              setIsConfirming(false);
            }}
          />
        ) : (
          <button
            type="button"
            disabled={placed === 0}
            onClick={() => setIsConfirming(true)}
            className="min-h-12 rounded-xl border-2 border-orange-700 font-bold text-orange-700 disabled:border-slate-200 disabled:text-slate-400"
          >
            {placed === 0 ? strings.nothingToClear : strings.clear}
          </button>
        )}
        <DeleteBuilds />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-lg font-extrabold">{strings.backup}</h3>
        <BackupSettings />
      </section>
    </Panel>
  );
}
