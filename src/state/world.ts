import { currentBuilds, useGameStore } from './gameStore';
import { herd } from './herd';
import { plateWorld, townWorld, type World } from './town';
import { useViewStore } from './viewStore';

let known: { inputs: unknown[]; world: World } | null = null;

/** What the scene shows right now. Only worked out again when something in it has changed. */
export function getWorld(): World {
  const state = useGameStore.getState();
  const { isTown } = useViewStore.getState();
  const inputs = [state.blocks, state.builds, state.town, state.currentBuildId, isTown];
  if (!known || inputs.some((input, i) => input !== known!.inputs[i])) {
    const builds = currentBuilds(state);
    const world = isTown
      ? townWorld(state.town, builds, state.currentBuildId)
      : plateWorld(state.blocks, state.town, builds, state.currentBuildId);
    known = { inputs, world };
  }
  return known.world;
}

export function useWorld(): World {
  useViewStore((state) => state.isTown);
  return useGameStore(getWorld);
}

/** The world with every animal where it is right now, instead of at home. */
export function getLivingWorld(): World & { homes: Map<string, string> } {
  const world = getWorld();
  return { ...world, ...herd.living(world.blocks) };
}
