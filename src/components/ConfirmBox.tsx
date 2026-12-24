interface Props {
  question: string;
  cancel: string;
  confirm: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Inline question before something that replaces or removes a build. */
export function ConfirmBox({ question, cancel, confirm, onCancel, onConfirm }: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-orange-50 p-3">
      <p className="font-semibold">{question}</p>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="min-h-12 flex-1 rounded-xl bg-white font-bold text-slate-700 shadow-sm">
          {cancel}
        </button>
        <button type="button" onClick={onConfirm} className="min-h-12 flex-1 rounded-xl bg-orange-700 font-bold text-white">
          {confirm}
        </button>
      </div>
    </div>
  );
}
