import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import { useStrings } from '../i18n';
import { useViewStore } from '../state/viewStore';
import { padDirection, STANDING } from '../state/walk';

const ARROWS = [
  { name: 'up', turn: 0, isActive: (_right: number, ahead: number) => ahead > 0 },
  { name: 'right', turn: 90, isActive: (right: number) => right > 0 },
  { name: 'down', turn: 180, isActive: (_right: number, ahead: number) => ahead < 0 },
  { name: 'left', turn: 270, isActive: (right: number) => right < 0 },
];

/** Hold an arrow to walk. The thumb can slide between directions without letting go. */
export function WalkPad({ side }: { side: 'left' | 'right' }) {
  const strings = useStrings();
  const walk = useViewStore((state) => state.walk);
  const setWalk = useViewStore((state) => state.setWalk);
  const activePointer = useRef<number | null>(null);

  const stop = useCallback(() => {
    activePointer.current = null;
    setWalk(STANDING);
  }, [setWalk]);

  useEffect(() => {
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', stop);
    return () => {
      window.removeEventListener('blur', stop);
      document.removeEventListener('visibilitychange', stop);
      stop();
    };
  }, [stop]);

  const steer = (event: PointerEvent<HTMLElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    setWalk(padDirection(event.clientX - left - width / 2, event.clientY - top - height / 2, width * 0.1));
  };

  // The camera controls listen on the whole document. Without stopPropagation, a thumb here
  // would disturb another finger that is turning the camera.
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    event.stopPropagation();
    if (activePointer.current !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    activePointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    steer(event);
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.pointerId === activePointer.current) steer(event);
  };
  const onPointerEnd = (event: PointerEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.pointerId === activePointer.current) stop();
  };

  return (
    <button
      type="button"
      // The arrow keys do the same, so the pad does not need its own keyboard stop.
      tabIndex={-1}
      aria-label={strings.walkPad}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      className={`walk-pad corner-${side}`}
    >
      <svg viewBox="0 0 120 120" aria-hidden>
        <path
          d="M46 4h28a8 8 0 0 1 8 8v26h26a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H82v26a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8V82H12a8 8 0 0 1-8-8V46a8 8 0 0 1 8-8h26V12a8 8 0 0 1 8-8z"
          fill="rgb(255 255 255 / 0.85)"
        />
        {ARROWS.map(({ name, turn, isActive }) => (
          <path
            key={name}
            d="M60 13 73 32H47z"
            transform={`rotate(${turn} 60 60)`}
            strokeWidth="5"
            strokeLinejoin="round"
            className={isActive(walk.right, walk.ahead) ? 'fill-green-600 stroke-green-600' : 'fill-sky-700 stroke-sky-700'}
          />
        ))}
      </svg>
    </button>
  );
}
