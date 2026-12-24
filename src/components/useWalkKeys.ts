import { useEffect } from 'react';
import { useViewStore } from '../state/viewStore';
import { padDirection, STANDING } from '../state/walk';

const KEYS: Record<string, [dx: number, dy: number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};

/** In walking mode, walk with the arrow keys or WASD on a computer. */
export function useWalkKeys() {
  useEffect(() => {
    const { setWalk } = useViewStore.getState();
    const held = new Set<string>();

    const update = () => {
      let [dx, dy] = [0, 0];
      for (const code of held) {
        dx += KEYS[code]![0];
        dy += KEYS[code]![1];
      }
      setWalk(padDirection(dx, dy, 0.5));
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!KEYS[event.code] || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!useViewStore.getState().isWalkMode || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      if (event.repeat) return;
      held.add(event.code);
      update();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (held.delete(event.code)) update();
    };
    const onBlur = () => {
      if (held.size === 0) return;
      held.clear();
      setWalk(STANDING);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
}
