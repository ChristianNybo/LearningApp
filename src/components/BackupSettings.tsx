import { useRef, useState } from 'react';
import { useStrings } from '../i18n';
import { readBackupFile, saveBackupFile } from '../services/backupFile';
import { applySave, parseSave, serializeGame, type SaveState } from '../state/persistence';
import { useViewStore } from '../state/viewStore';
import { ConfirmBox } from './ConfirmBox';

/** Saves every build to a file, and restores them from one. */
export function BackupSettings() {
  const { parents: strings } = useStrings();
  const requestHome = useViewStore((state) => state.requestHome);
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<SaveState | null>(null);
  /** The game as it was before restoring, so a wrong file can be undone. */
  const [previous, setPrevious] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const choose = async (file: File | undefined) => {
    if (!file) return;
    const text = await readBackupFile(file);
    const save = text === null ? null : parseSave(text);
    setPending(save);
    setMessage(save ? '' : strings.backupUnreadable);
  };

  const restore = (save: SaveState) => {
    applySave(save);
    requestHome();
    setPending(null);
  };

  const buttonLook = 'min-h-12 flex-1 rounded-xl border-2 border-sky-700 px-2 font-bold text-sky-700';
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-600">{strings.backupHelp}</p>
      <div className="flex gap-2">
        <button
          type="button"
          className={buttonLook}
          onClick={() => void saveBackupFile(serializeGame()).then((isDone) => setMessage(isDone ? strings.backupMade : ''))}
        >
          {strings.makeBackup}
        </button>
        <button type="button" className={buttonLook} onClick={() => input.current?.click()}>
          {strings.restoreBackup}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        hidden
        aria-label={strings.restoreBackup}
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          // Lets the same file be chosen again.
          event.target.value = '';
        }}
      />
      {pending && (
        <ConfirmBox
          question={strings.restoreQuestion(
            pending.builds.length,
            pending.builds.reduce((sum, { blocks }) => sum + Object.keys(blocks).length, 0),
          )}
          cancel={strings.cancel}
          confirm={strings.confirmRestore}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            setPrevious(serializeGame());
            restore(pending);
            setMessage(strings.backupRestored);
          }}
        />
      )}
      {message && (
        <p role="status" className="font-semibold text-slate-700">
          {message}
        </p>
      )}
      {previous && !pending && (
        <button
          type="button"
          className={buttonLook}
          onClick={() => {
            const save = parseSave(previous);
            if (save) restore(save);
            setPrevious(null);
            setMessage(strings.restoreUndone);
          }}
        >
          {strings.undoRestore}
        </button>
      )}
    </div>
  );
}
