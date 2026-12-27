import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Raycaster, Vector2, Vector3, type Mesh, type MeshBasicMaterial } from 'three';
import { traitsOf } from '../blocks/catalog';
import { layerOf } from '../blocks/dinosaurs';
import { openGhosts } from '../blocks/guides';
import { turnTowards, typeOf } from '../blocks/placed';
import { areaOf, guideOf, useGameStore } from '../state/gameStore';
import { GROUND_Y, toKey } from '../state/grid';
import { herd } from '../state/herd';
import { useEggStore, type Egg } from '../state/eggs';
import { useHungerStore } from '../state/hunger';
import { findSpot } from '../state/placement';
import { useViewStore } from '../state/viewStore';
import { getLivingWorld } from '../state/world';
import type { Coordinates, InteractionMode } from '../types';
import { computeHomeView, isTooFar } from './framing';
import { distanceTo, pickMoving, pickVoxel } from './pickVoxel';
import { createTapTracker } from './tapTracker';

const PULSE_MS = 320;
const COLORS: Record<InteractionMode, string> = { build: '#ffffff', break: '#ff9f43' };

const raycaster = new Raycaster();
const pointer = new Vector2();
const ahead = new Vector3();

function showAt(mesh: Mesh, { x, y, z }: Coordinates, mode: InteractionMode, scale: number, opacity: number) {
  mesh.visible = true;
  if (y === GROUND_Y) {
    mesh.position.set(x + 0.5, 0.03, z + 0.5);
    mesh.scale.set(scale, 0.04, scale);
  } else {
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    mesh.scale.setScalar(scale);
  }
  const material = mesh.material as MeshBasicMaterial;
  material.color.set(COLORS[mode]);
  material.opacity = opacity;
}

/** Turns taps into placed or removed blocks and greeted animals, and shows the hover ghost and tap pulse. */
export function Interaction() {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const ghost = useRef<Mesh>(null);
  const pulse = useRef<Mesh>(null);
  /** Last mouse position. Stays null for touch, which has no hover. */
  const hover = useRef<{ x: number; y: number } | null>(null);
  const activePulse = useRef<{ at: Coordinates; mode: InteractionMode; start: number } | null>(null);

  const facing = useRef(() => {
    camera.getWorldDirection(ahead);
    return turnTowards(ahead.x, ahead.z);
  }).current;

  const aim = useRef((clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    return raycaster.ray;
  }).current;

  /** What is under a point right now, also if it is an animal on its way from one cell to the next. */
  const pickAt = useRef((clientX: number, clientY: number) => {
    const { origin, direction } = aim(clientX, clientY);
    const now = performance.now();
    const { blocks, homes, ...bounds } = getLivingWorld();
    const pick = pickVoxel(origin, direction, blocks, bounds);
    const moving = pickMoving(origin, direction, herd.moving(now), ({ home }) => herd.poseOf(home, now)!);
    if (moving && moving.distance <= (pick ? distanceTo(pick, origin, direction) : Infinity)) {
      return { block: moving.figure.at, place: null, blocks, homes };
    }
    return { block: null, place: null, ...pick, blocks, homes };
  }).current;

  /** The animal under a point, if the child is there to look at it and not to build. */
  const animalAt = useRef((clientX: number, clientY: number) => {
    if (!useViewStore.getState().isWalkMode || useGameStore.getState().mode !== 'build') return null;
    const { block: cell, blocks, homes } = pickAt(clientX, clientY);
    const block = cell && blocks[toKey(cell)];
    if (!block || !traitsOf(typeOf(block)).isAnimal) return null;
    return { key: homes.get(toKey(cell)) ?? toKey(cell), type: typeOf(block) };
  }).current;

  /** The egg under a point, which is tapped to help it hatch. */
  const eggAt = useRef((clientX: number, clientY: number): Egg | null => {
    if (useGameStore.getState().mode !== 'build') return null;
    const { block, blocks } = pickAt(clientX, clientY);
    const type = block && blocks[toKey(block)] ? layerOf(typeOf(blocks[toKey(block)]!)) : null;
    return type && { key: toKey(block!), type };
  }).current;

  /** The missing block of the model under a point, if it can be placed now. */
  const ghostAt = useRef((clientX: number, clientY: number): Coordinates | null => {
    const { origin, direction } = aim(clientX, clientY);
    const { blocks, ghosts, ...bounds } = getLivingWorld();
    const open = openGhosts(ghosts);
    // Tapped as whole cells, whatever their shape.
    const cells = Object.fromEntries(Object.keys(open).map((key) => [key, 'wood' as const]));
    const block = pickVoxel(origin, direction, { ...cells, ...blocks }, bounds)?.block;
    return block && open[toKey(block)] ? block : null;
  }).current;

  /** The unfinished model under a tap in the town, which is built on its own plate. */
  const modelAt = useRef((clientX: number, clientY: number) => {
    if (!useGameStore.getState().isTown) return null;
    const { origin, direction } = aim(clientX, clientY);
    const { blocks, ghosts, ...world } = getLivingWorld();
    const pick = pickVoxel(origin, direction, { ...ghosts, ...blocks }, world);
    const cell = pick?.block ?? pick?.place;
    return cell ? world.modelAt(cell) : null;
  }).current;

  /** The point in the town under a tap, if the squares there are too small to build on. */
  const farPointAt = useRef((clientX: number, clientY: number) => {
    const { isWalkMode, hudTop, hudBottom } = useViewStore.getState();
    if (!useGameStore.getState().isTown || isWalkMode) return null;
    const { origin, direction } = aim(clientX, clientY);
    const { blocks, homes: _homes, ...bounds } = getLivingWorld();
    const pick = pickVoxel(origin, direction, blocks, bounds);
    if (!pick) return null;
    const distance = distanceTo(pick, origin, direction);
    const plate = computeHomeView(canvas.clientWidth, canvas.clientHeight, hudTop, hudBottom);
    if (!isTooFar(distance, plate.distance, canvas.clientHeight)) return null;
    return { x: origin.x + direction.x * distance, z: origin.z + direction.z * distance };
  }).current;

  const targetAt = useRef((clientX: number, clientY: number): Coordinates | null => {
    if (animalAt(clientX, clientY) || eggAt(clientX, clientY)) return null;
    const { mode, selectedBlock } = useGameStore.getState();
    if (mode === 'build' && guideOf(useGameStore.getState())) return ghostAt(clientX, clientY);
    const { block, place, blocks } = pickAt(clientX, clientY);
    if (mode === 'break') return block;
    if (!place) return null;
    if (!traitsOf(selectedBlock).isTile) return findSpot(blocks, selectedBlock, facing(), place, areaOf(useGameStore.getState()).isInside)?.at ?? null;
    // Floor tiles go on the ground, so on top of a block there is nothing to cover.
    return place.y === 0 ? { ...place, y: GROUND_Y } : null;
  }).current;

  useEffect(() => {
    const taps = createTapTracker();

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (event.pointerType !== 'mouse') hover.current = null;
      taps.down(event.pointerId, event.clientX, event.clientY);
    };

    const onMove = (event: PointerEvent) => {
      taps.move(event.pointerId, event.clientX, event.clientY);
      if (event.pointerType !== 'mouse') return;
      const isHovering = event.target === canvas && !taps.isDragging() && (event.buttons & ~1) === 0;
      const next = isHovering ? { x: event.clientX, y: event.clientY } : null;
      if (next || hover.current) invalidate();
      hover.current = next;
    };

    const onUp = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (!taps.up(event.pointerId, event.clientX, event.clientY)) return;
      const animal = animalAt(event.clientX, event.clientY);
      if (animal) {
        herd.pause(animal.key, performance.now());
        if (!useHungerStore.getState().feed(animal.key)) useViewStore.getState().greet(animal.key, animal.type);
        invalidate();
        return;
      }
      const egg = eggAt(event.clientX, event.clientY);
      if (egg) {
        useEggStore.getState().open(egg);
        return;
      }
      const model = modelAt(event.clientX, event.clientY);
      if (model !== null) {
        useGameStore.getState().openBuild(model);
        useViewStore.getState().requestHome();
        return;
      }
      const far = farPointAt(event.clientX, event.clientY);
      if (far) {
        useViewStore.getState().requestCloseUp(far.x, far.z);
        return;
      }
      const at = targetAt(event.clientX, event.clientY);
      if (!at) {
        const state = useGameStore.getState();
        if (guideOf(state) && state.mode === 'build') state.missGuide();
        return;
      }
      const { mode, placeBlock, breakBlock } = useGameStore.getState();
      const changed = mode === 'build' ? placeBlock(at, facing()) : breakBlock(at);
      if (changed) {
        activePulse.current = { at, mode, start: performance.now() };
        invalidate();
      }
    };

    const onCancel = (event: PointerEvent) => taps.cancel(event.pointerId);
    const onBlur = () => taps.reset();
    const onLeave = () => {
      hover.current = null;
      invalidate();
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerleave', onLeave);
    // Releases can happen outside the canvas, for example over the HUD.
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', onBlur);
    const unsubscribe = useGameStore.subscribe(() => invalidate());
    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onBlur);
      unsubscribe();
    };
  }, [animalAt, canvas, eggAt, facing, farPointAt, invalidate, modelAt, targetAt]);

  useFrame(() => {
    if (!ghost.current || !pulse.current) return;

    const { mode, inventory, settings } = useGameStore.getState();
    const canAct = mode === 'break' || settings.creativeMode || inventory > 0;
    const at = hover.current && canAct && !farPointAt(hover.current.x, hover.current.y) ? targetAt(hover.current.x, hover.current.y) : null;
    if (at) showAt(ghost.current, at, mode, mode === 'build' ? 0.98 : 1.04, 0.5);
    else ghost.current.visible = false;

    const running = activePulse.current;
    const progress = running ? (performance.now() - running.start) / PULSE_MS : 1;
    if (running && progress < 1) {
      showAt(pulse.current, running.at, running.mode, 1.02 + progress * 0.35, 0.7 * (1 - progress));
      invalidate();
    } else {
      pulse.current.visible = false;
      activePulse.current = null;
    }
  });

  return [ghost, pulse].map((ref, index) => (
    <mesh key={index} ref={ref} visible={false} renderOrder={1}>
      <boxGeometry />
      <meshBasicMaterial transparent depthWrite={false} />
    </mesh>
  ));
}
