import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { DINOSAURS, isDinosaur, layerOf } from '../blocks/dinosaurs';
import { blockIcon } from '../blocks/faces';
import { typeOf } from '../blocks/placed';
import { useStrings } from '../i18n';
import { createNest, useEggStore, type Egg } from '../state/eggs';
import { currentBuilds, useGameStore } from '../state/gameStore';
import { fromKey } from '../state/grid';
import { useViewStore } from '../state/viewStore';
import { getWorld, useWorld } from '../state/world';
import type { BlockMap } from '../types';

const CHECK_MS = 1000;

const typesIn = (blocks: BlockMap) => Object.values(blocks).map(typeOf);

function Bubble({ egg }: { egg: Egg }) {
  const strings = useStrings();
  const { x, y, z } = fromKey(egg.key);
  return (
    <group position={[x + 0.5, y + 1.1, z + 0.5]}>
      {/* Only the bubble itself takes taps, or its empty box would cover what is under it. */}
      <Html center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
        <button
          type="button"
          aria-label={strings.egg.help(strings.blocks[DINOSAURS[egg.type].egg])}
          // The camera must not take the tap for the start of a drag.
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => useEggStore.getState().open(egg)}
          className="hunger-bubble egg-bubble pointer-events-auto grid size-12 cursor-pointer place-items-center rounded-2xl bg-white  shadow-md select-none"
        >
          <img src={blockIcon(DINOSAURS[egg.type].egg)} alt="" className="size-11" />
        </button>
      </Html>
    </group>
  );
}

/** Lets dinosaurs lay eggs now and then, and shows where the eggs are. */
export function Eggs() {
  const camera = useThree((state) => state.camera);
  // Until the scene is connected to the page, the first bubble would get lost.
  const isConnected = useThree((state) => Boolean(state.events.connected));
  const { blocks } = useWorld();
  const eggs = useMemo(
    () =>
      Object.entries(blocks).flatMap(([key, block]): Egg[] => {
        const type = layerOf(typeOf(block));
        return type ? [{ key, type }] : [];
      }),
    [blocks],
  );

  useEffect(() => {
    const nest = createNest();
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return;
      const here = new Set(typesIn(getWorld().blocks).filter(isDinosaur));
      const withEgg = new Set(currentBuilds(useGameStore.getState()).flatMap((build) => typesIn(build.blocks)).flatMap((type) => layerOf(type) ?? []));
      const child = useViewStore.getState().isWalkMode ? camera.position : null;
      // One at a time, and without a word, so that the eggs are there to be discovered. Without room for it, the dinosaur tries again soon.
      const now = performance.now();
      const type = nest.due(here, withEgg, now).find((kind) => useGameStore.getState().layEgg(kind, child));
      if (!type) return;
      nest.laid(now);
      useEggStore.getState().restart(type);
    }, CHECK_MS);
    return () => window.clearInterval(timer);
  }, [camera]);

  return isConnected && eggs.map((egg) => <Bubble key={egg.key} egg={egg} />);
}
