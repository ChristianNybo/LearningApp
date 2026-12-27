import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Group } from 'three';
import { traitsOf } from '../blocks/catalog';
import { FOODS, isAnimalType } from '../blocks/food';
import { typeOf } from '../blocks/placed';
import { useStrings } from '../i18n';
import { useGameStore } from '../state/gameStore';
import { fromKey } from '../state/grid';
import { herd } from '../state/herd';
import { useHungerStore, type Animal, type HungryAnimal } from '../state/hunger';
import { getWorld, useWorld } from '../state/world';

const CHECK_MS = 1000;
/** Free height between an animal and its bubble. */
const GAP = 0.2;

const animalsIn = (blocks: ReturnType<typeof getWorld>['blocks']): Animal[] =>
  Object.entries(blocks).flatMap(([key, block]) => {
    const type = typeOf(block);
    return isAnimalType(type) ? [{ key, type }] : [];
  });

/** Shows what a hungry animal wants, and follows it around. Tapping it starts the feeding. */
function Bubble({ animal: { key, type, amount } }: { animal: HungryAnimal }) {
  const strings = useStrings();
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const follow = useRef(() => {
    const { x, y, z } = herd.poseOf(key, performance.now()) ?? fromKey(key);
    group.current?.position.set(x + 0.5, y + (traitsOf(type).size?.[1] ?? 1) + GAP, z + 0.5);
  }).current;
  useLayoutEffect(() => {
    follow();
    invalidate();
  }, [follow, invalidate]);
  useFrame(follow);

  return (
    <group ref={group}>
      {/* Only the bubble itself takes taps, or its empty box would cover what is under it. */}
      <Html center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
        <button
          type="button"
          aria-label={strings.hunger.wants(type, amount)}
          // The camera must not take the tap for the start of a drag.
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => {
            herd.pause(key, performance.now());
            useHungerStore.getState().feed(key);
          }}
          className="hunger-bubble pointer-events-auto flex h-12 min-w-16 cursor-pointer items-center justify-center gap-1 rounded-2xl bg-white px-2 text-2xl font-black text-amber-800 shadow-md select-none"
        >
          <span aria-hidden>{FOODS[type]}</span>
          <span aria-hidden>{amount}</span>
        </button>
      </Html>
    </group>
  );
}

/** Makes animals hungry now and then, and shows who is. */
export function HungerBubbles() {
  const { blocks } = useWorld();
  const hungry = useHungerStore((state) => state.hungry);

  useEffect(() => useHungerStore.getState().keep(animalsIn(blocks)), [blocks]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return;
      const { maxNumber } = useGameStore.getState().settings.math;
      useHungerStore.getState().tick(animalsIn(getWorld().blocks), maxNumber, performance.now());
    }, CHECK_MS);
    return () => window.clearInterval(timer);
  }, []);

  return hungry.map((animal) => <Bubble key={animal.key} animal={animal} />);
}
