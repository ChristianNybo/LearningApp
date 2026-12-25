import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  label: string;
  /** The `data-item` of the chosen button, which is kept in sight. */
  chosen: string;
  className?: string;
  children: ReactNode;
}

/** A row of buttons that scrolls sideways when there is no room for all of them. */
export function ScrollRow({ label, chosen, className = '', children }: Props) {
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const button = row.current?.querySelector<HTMLElement>(`[data-item="${chosen}"]`);
    if (!row.current || !button) return;
    const { offsetLeft, offsetWidth } = button;
    const { scrollLeft, clientWidth } = row.current;
    if (offsetLeft < scrollLeft || offsetLeft + offsetWidth > scrollLeft + clientWidth) {
      row.current.scrollTo({ left: offsetLeft - (clientWidth - offsetWidth) / 2, behavior: 'smooth' });
    }
  }, [chosen]);

  return (
    <div
      ref={row}
      role="group"
      aria-label={label}
      // A mouse wheel only scrolls up and down, so turn that into sideways.
      onWheel={(event) => row.current?.scrollBy({ left: event.deltaY + event.deltaX })}
      className={`scroll-row relative flex min-w-0 gap-1 ${className}`}
    >
      {children}
    </div>
  );
}
