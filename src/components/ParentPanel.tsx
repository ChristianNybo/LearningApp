import { useId, useState } from 'react';
import { LANGUAGE_NAMES, LOCALES, useStrings } from '../i18n';
import { speech } from '../services/speech';
import { useGameStore } from '../state/gameStore';
import { LOCALE_CODES, MATH_KINDS, SPELLING_KINDS, type LocaleCode } from '../types';
import { BackupSettings } from './BackupSettings';
import { ConfirmBox } from './ConfirmBox';
import { DeleteBuilds } from './DeleteBuilds';
import { CheckIcon } from './icons';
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

interface SeveralProps<T extends string> {
  label: string;
  values: readonly T[];
  options: readonly T[];
  names: Record<T, string>;
  onChange: (values: T[]) => void;
}

/** Any number of options, but always at least one. */
function Several<T extends string>({ label, values, options, names, onChange }: SeveralProps<T>) {
  const id = useId();
  const toggle = (option: T) => {
    const next = options.filter((item) => (item === option ? !values.includes(item) : values.includes(item)));
    if (next.length > 0) onChange(next);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="font-semibold text-slate-600">
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="grid grid-cols-2 gap-1.5">
        {options.map((option) => {
          const isOn = values.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(option)}
              className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-2 text-left text-sm leading-tight font-bold ${isOn ? 'border-sky-700 bg-sky-50 text-sky-900' : 'border-slate-200 text-slate-600'}`}
            >
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-md [&_svg]:size-4 ${isOn ? 'bg-sky-700 text-white' : 'border-2 border-slate-300'}`}
              >
                {isOn && <CheckIcon />}
              </span>
              {names[option]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ParentPanel({ onClose }: { onClose: () => void }) {
  const { parents: strings } = useStrings();
  const settings = useGameStore((state) => state.settings);
  const updateSettings = useGameStore((state) => state.updateSettings);
  const isTown = useGameStore((state) => state.isTown);
  const clearWorld = useGameStore((state) => state.clearWorld);
  const placed = useGameStore((state) => Object.keys(state.blocks).length);
  const [isConfirming, setIsConfirming] = useState(false);
  const { locale, math, spelling, creativeMode, walkPad } = settings;

  /** Says something at once, so a parent hears whether the phone has a voice for the language. */
  const changeLanguage = (next: LocaleCode) => {
    updateSettings({ locale: next });
    void speech.speak(LOCALES[next].praise.slice(0, 3).join(' '), next);
  };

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
      <Choice
        label={strings.language}
        value={locale}
        options={LOCALE_CODES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
        onChange={changeLanguage}
      />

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
        <Several
          label={strings.kinds}
          values={math.kinds}
          options={MATH_KINDS}
          names={strings.mathKinds}
          onChange={(kinds) => updateSettings({ math: { ...math, kinds } })}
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
        <Several
          label={strings.kinds}
          values={spelling.kinds}
          options={SPELLING_KINDS}
          names={strings.spellingKinds}
          onChange={(kinds) => updateSettings({ spelling: { ...spelling, kinds } })}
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
        {/* In the town it would not be clear which plate this is about. Builds can still be deleted by picture. */}
        {isTown ? null : isConfirming ? (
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
