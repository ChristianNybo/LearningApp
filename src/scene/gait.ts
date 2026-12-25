import type { Animal, Leg } from '../blocks/models';

/** How far and high a penguin's feet go, in blocks. */
const WADDLE = { roll: 0.17, twist: 0.14, raise: 0.09, reach: 0.08 };
const HOP = { height: 0.26, stretch: 0.7 };
const ARM_SWING = 0.55;
const FLIPPER_SPREAD = 0.5;

export interface LegPose {
  /** Turn around the hip, in radians. Negative is forward. */
  angle: number;
  /** How far the leg is pulled up, and moved forward. */
  raise: number;
  reach: number;
}

export interface Gait {
  legs: LegPose[];
  arms: number[];
  /** Height of the body, so that the feet touch the ground. */
  lift: number;
  /** Leaning to the side, and turning with it. */
  roll: number;
  twist: number;
}

const lengthOf = ({ box, pivot, sits }: Leg) => (sits ? box[5] - pivot[2] : pivot[1] - box[1]);

/** The largest swing that keeps a foot in place on the ground while the body moves past it. */
export const swingOf = (leg: Leg, cycles: number) => Math.asin(Math.min(0.5, 1 / (4 * lengthOf(leg) * cycles)));

/** Height of the lowest corner of a leg, measured from the ground when the body is at its usual height. */
export function lowestPoint({ box, pivot }: Leg, { angle, raise }: LegPose) {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const corners = [box[1], box[4]].flatMap((y) => [box[2], box[5]].map((z) => (y - pivot[1]) * cos - (z - pivot[2]) * sin));
  return pivot[1] + Math.min(...corners) + raise;
}

/**
 * How an animal moves its limbs. `stride` goes from 0 to 1 through a step of one block, `pace` from 0 to 1
 * as it gets going, and `effort` is lower for small steps on the spot.
 */
export function gaitOf({ legs, arms = [], gait }: Animal, stride: number, pace: number, effort = 1): Gait {
  const phase = stride * Math.PI * 2 * gait.cycles;
  if (gait.kind === 'waddle') {
    const rock = Math.sin(phase) * pace;
    return {
      // Leans over one foot while the other one is lifted and brought forward.
      legs: legs.map(({ side }) => ({
        angle: 0,
        raise: WADDLE.raise * Math.max(0, side * rock),
        reach: -WADDLE.reach * side * Math.cos(phase) * pace * effort,
      })),
      arms: arms.map((_, i) => (i === 0 ? -1 : 1) * pace * (FLIPPER_SPREAD + 0.12 * Math.sin(phase * 2))),
      lift: 0,
      roll: WADDLE.roll * rock,
      twist: WADDLE.twist * rock,
    };
  }
  if (gait.kind === 'hop') {
    // Off the ground between two landings, with the hind legs stretched back and the front legs forward.
    const air = Math.abs(Math.sin(phase / 2)) * pace * effort;
    return {
      legs: legs.map((_, i) => ({ angle: (i < 2 ? 1 : -1) * HOP.stretch * air, raise: 0, reach: 0 })),
      arms: [],
      lift: HOP.height * air,
      roll: 0,
      twist: 0,
    };
  }
  const poses = legs.map((leg) => {
    const own = phase + (leg.isOpposite ? Math.PI : 0);
    const standing = leg.sits ? (Math.PI / 2) * pace : 0;
    return {
      angle: standing - swingOf(leg, gait.cycles) * Math.sin(own) * pace * effort,
      // Lifted while it swings forward, and highest as it passes the leg that stands.
      raise: 0.18 * lengthOf(leg) * Math.max(0, Math.cos(own)) * pace,
      reach: 0,
    };
  });
  return {
    legs: poses,
    arms: arms.map((_, i) => (i === 0 ? 1 : -1) * ARM_SWING * Math.sin(phase) * pace),
    lift: -Math.min(...legs.map((leg, i) => lowestPoint(leg, poses[i]!))),
    roll: 0.02 * Math.sin(phase) * pace,
    twist: 0,
  };
}
