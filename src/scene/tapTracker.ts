/** Finger travel, in CSS pixels, beyond which a press counts as a camera drag. */
export const TAP_SLOP = 10;

/**
 * Tells single taps apart from drags and pinches. Once a second finger lands, nothing
 * counts as a tap until every finger has been lifted.
 */
export function createTapTracker(slop = TAP_SLOP) {
  const starts = new Map<number, { x: number; y: number }>();
  let spoiled = false;

  const forget = (id: number) => {
    starts.delete(id);
    if (starts.size === 0) spoiled = false;
  };

  const move = (id: number, x: number, y: number) => {
    const start = starts.get(id);
    if (start && Math.hypot(x - start.x, y - start.y) > slop) spoiled = true;
  };

  return {
    down(id: number, x: number, y: number) {
      starts.set(id, { x, y });
      if (starts.size > 1) spoiled = true;
    },
    move,
    /** Returns true when this release completes a clean tap. */
    up(id: number, x: number, y: number): boolean {
      if (!starts.has(id)) return false;
      move(id, x, y);
      const isTap = !spoiled;
      forget(id);
      return isTap;
    },
    cancel(id: number) {
      if (!starts.has(id)) return;
      spoiled = true;
      forget(id);
    },
    reset() {
      starts.clear();
      spoiled = false;
    },
    isDragging: () => spoiled,
  };
}
