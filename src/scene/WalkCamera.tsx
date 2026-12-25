import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Euler, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { useViewStore } from '../state/viewStore';
import { getLivingWorld } from '../state/world';
import { fly, readPose, setLens, type PoseFlight } from './pose';
import { eyeHeight, moveWalker, settle, type Walker } from './walker';

/** Blocks per second. */
const SPEED = 3.6;
/** Radians turned per pixel dragged. */
const TURN_SPEED = 0.006;
const MAX_PITCH = 1.4;
const NEAR = 0.05;

const euler = new Euler(0, 0, 0, 'YXZ');

/** Narrow portrait screens need a taller view to show enough to the sides. */
const fieldOfView = (width: number, height: number) => (width < height ? 78 : 58);

/** Starts just outside the grid on the side the camera was on, facing the middle. */
function startWalking(camera: PerspectiveCamera) {
  const { blocks, minX, minZ, maxX, maxZ } = getLivingWorld();
  const [centerX, centerZ] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
  const angle = Math.atan2(camera.position.x - centerX, camera.position.z - centerZ);
  const reach = Math.max(maxX - minX, maxZ - minZ) * 0.875;
  const x = Math.min(maxX + 2, Math.max(minX - 2, centerX + Math.sin(angle) * reach));
  const z = Math.min(maxZ + 2, Math.max(minZ - 2, centerZ + Math.cos(angle) * reach));
  const walker: Walker = settle(blocks, { x, z, floor: 0 });
  return { walker, yaw: Math.atan2(x - centerX, z - centerZ), pitch: -0.08 };
}

/** First-person camera: the pad walks, and dragging turns the head on the spot. */
export function WalkCamera() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const { width, height } = useThree((state) => state.size);

  const walker = useRef<Walker>({ x: 0, z: 0, floor: 0 });
  const look = useRef({ yaw: 0, pitch: 0 });
  /** Actual eye position. It follows the walker smoothly over steps and under doors. */
  const eyeY = useRef(0);
  /** Smoothed walking direction, so starting and stopping is not abrupt. */
  const stride = useRef({ right: 0, ahead: 0 });
  const flight = useRef<PoseFlight | null>(null);

  useLayoutEffect(() => {
    const start = startWalking(camera);
    walker.current = start.walker;
    look.current = { yaw: start.yaw, pitch: start.pitch };
    eyeY.current = start.walker.floor + eyeHeight(getLivingWorld().blocks, start.walker);
    camera.near = NEAR;
    const { innerWidth, innerHeight } = window;
    flight.current = {
      start: performance.now(),
      from: readPose(camera),
      to: {
        position: new Vector3(start.walker.x, eyeY.current, start.walker.z),
        quaternion: new Quaternion().setFromEuler(euler.set(start.pitch, start.yaw, 0)),
        fov: fieldOfView(innerWidth, innerHeight),
        shiftY: 0,
      },
    };
    invalidate();
  }, [camera, invalidate]);

  useLayoutEffect(() => {
    if (flight.current) flight.current.to.fov = fieldOfView(width, height);
    else setLens(camera, width, height, fieldOfView(width, height), 0);
    invalidate();
  }, [camera, height, invalidate, width]);

  useEffect(() => {
    let turning: { id: number; x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => {
      if (turning || (event.pointerType === 'mouse' && event.button !== 0)) return;
      turning = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== turning?.id) return;
      // Like phone games: swipe right to look right, swipe up to look up.
      const { yaw, pitch } = look.current;
      look.current = {
        yaw: yaw - (event.clientX - turning.x) * TURN_SPEED,
        pitch: Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch - (event.clientY - turning.y) * TURN_SPEED)),
      };
      turning = { id: event.pointerId, x: event.clientX, y: event.clientY };
      invalidate();
    };
    const onEnd = (event: PointerEvent) => {
      if (event.pointerId === turning?.id) turning = null;
    };
    const onBlur = () => {
      turning = null;
    };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    window.addEventListener('blur', onBlur);
    // Frames are only drawn on demand, so walking has to ask for the first one.
    const unsubscribe = useViewStore.subscribe((now, before) => now.walk !== before.walk && invalidate());
    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      window.removeEventListener('blur', onBlur);
      unsubscribe();
    };
  }, [canvas, invalidate]);

  useFrame((_state, delta) => {
    if (flight.current) {
      if (fly(camera, width, height, flight.current)) flight.current = null;
      invalidate();
      return;
    }
    const world = getLivingWorld();
    const { blocks } = world;
    const { walk } = useViewStore.getState();
    // The first frame after a pause reports the whole pause, so cap it.
    const seconds = Math.min(delta, 0.05);

    const step = stride.current;
    const isWalking = walk.right !== 0 || walk.ahead !== 0;
    if (isWalking || Math.hypot(step.right, step.ahead) > 0.02) {
      const ease = 1 - Math.exp(-seconds * 14);
      step.right += (walk.right - step.right) * ease;
      step.ahead += (walk.ahead - step.ahead) * ease;
      const reach = SPEED * seconds;
      walker.current = moveWalker(blocks, walker.current, look.current.yaw, step.right * reach, step.ahead * reach, world);
      invalidate();
    } else {
      step.right = step.ahead = 0;
    }
    walker.current = settle(blocks, walker.current);

    const goalY = walker.current.floor + eyeHeight(blocks, walker.current);
    if (Math.abs(goalY - eyeY.current) > 0.005) {
      eyeY.current += (goalY - eyeY.current) * (1 - Math.exp(-seconds * 12));
      invalidate();
    } else {
      eyeY.current = goalY;
    }
    camera.position.set(walker.current.x, eyeY.current, walker.current.z);
    camera.quaternion.setFromEuler(euler.set(look.current.pitch, look.current.yaw, 0));
  }, -1);

  return null;
}
