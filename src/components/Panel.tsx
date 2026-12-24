import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { CloseIcon } from './icons';

interface Props {
  title: string;
  closeLabel: string;
  onClose: () => void;
  /** Shown next to the close button. */
  aside?: ReactNode;
  children: ReactNode;
  /** Stays on screen below the scrolling content. */
  footer?: ReactNode;
}

/** Tall dialog where only the content scrolls, so the ways to close it are always visible. */
export function Panel({ title, closeLabel, onClose, aside, children, footer }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const isOutside = ({ clientX, clientY }: MouseEvent) => {
    const { left, right, top, bottom } = dialog.current!.getBoundingClientRect();
    return clientX < left || clientX > right || clientY < top || clientY > bottom;
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      // The press must also start outside, so letting go of the gear button never closes the menu.
      onPointerDown={(event) => {
        pressedOutside.current = isOutside(event);
      }}
      onClick={(event) => {
        if (event.target === dialog.current && pressedOutside.current && isOutside(event)) onClose();
      }}
      aria-label={title}
      className="sheet panel"
    >
      <div className="flex shrink-0 items-center justify-between">
        <h2 className="pl-1 text-2xl font-extrabold">{title}</h2>
        <div className="flex items-center gap-3">
          {aside}
        <button
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
          className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-600"
        >
          <CloseIcon />
        </button>
        </div>
      </div>
      <div className="panel-content">{children}</div>
      {footer}
    </dialog>
  );
}
