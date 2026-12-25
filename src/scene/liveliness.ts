import type { Coordinates } from '../types';

const HOP_MS = 700;
const HOPS = 2;
const HOP_HEIGHT = 0.4;

/** Largest turn of the head to either side, in radians. Small enough to stay out of the walls next to it. */
export const LOOK = 0.4;

/** How an animal holds itself at a moment. Angles are in radians. */
export interface Stance {
  /** Height compared with standing still. */
  breath: number;
  look: number;
  nod: number;
  wag: number;
}

export const STILL: Stance = { breath: 1, look: 0, nod: 0, wag: 0 };

/** Animals in different cells move at different times. */
export const phaseOf = ({ x, y, z }: Coordinates) => Math.abs(Math.sin(x * 12.9898 + y * 37.719 + z * 78.233) * 1000) % 100;

/** Looks one way for a while, then another, and wags the tail now and then. */
export function stanceAt(seconds: number, phase: number): Stance {
  const t = seconds + phase;
  const interest = Math.sin(t * 0.55) + Math.sin(t * 0.34 + phase);
  const liveliness = Math.max(0, Math.sin(t * 0.45 + phase * 2));
  return {
    breath: 1 + 0.012 * Math.sin(t * 2.2),
    look: LOOK * Math.tanh(2.5 * interest),
    nod: 0.05 * Math.sin(t * 0.9),
    wag: (0.08 + 0.4 * liveliness) * Math.sin(t * 7),
  };
}

/** Height above the ground after being greeted. Null when the hop is over. */
export function hopHeight(msSinceGreeting: number): number | null {
  const t = msSinceGreeting / HOP_MS;
  if (t < 0 || t >= 1) return null;
  return HOP_HEIGHT * (1 - t * 0.5) * Math.abs(Math.sin(t * Math.PI * HOPS));
}

/** The bounce of a toy animal that is being walked along. `stride` goes from 0 to 1 through a step. */
export function gaitAt(stride: number | null): { lift: number; sway: number } {
  if (stride === null) return { lift: 0, sway: 0 };
  return { lift: 0.07 * Math.abs(Math.sin(stride * Math.PI * 2)), sway: 0.035 * Math.sin(stride * Math.PI * 2) };
}
