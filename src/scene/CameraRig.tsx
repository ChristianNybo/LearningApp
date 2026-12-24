import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Spherical, Vector3, type PerspectiveCamera } from 'three';
import { useViewStore } from '../state/viewStore';
import { walkFrom } from '../state/walk';
import { CAMERA_TARGET, computeHomeView } from './framing';

const HOME_FOCUS = new Vector3(...CAMERA_TARGET);
const HOME_DURATION_MS = 450;
/** Walking speed in blocks per second. Faster when zoomed out, so it feels the same on screen. */
const walkSpeed = (distance: number) => Math.min(14, Math.max(4, distance * 0.3));
const offset = new Vector3();
const spherical = new Spherical();

function moveCamera(camera: PerspectiveCamera, focus: Vector3, radius: number, polar: number, azimuth: number) {
  camera.position.setFromSphericalCoords(radius, polar, azimuth).add(focus);
  camera.lookAt(focus);
}

const readCamera = (camera: PerspectiveCamera, focus: Vector3) =>
  spherical.setFromVector3(offset.copy(camera.position).sub(focus));

interface Flight {
  start: number;
  focus: Vector3;
  radius: number;
  polar: number;
  azimuth: number;
}

export function CameraRig() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const { width, height } = useThree((state) => state.size);
  const hudTop = useViewStore((state) => state.hudTop);
  const hudBottom = useViewStore((state) => state.hudBottom);
  const homeRequests = useViewStore((state) => state.homeRequests);

  const home = useMemo(
    () => computeHomeView(width, height, hudTop, hudBottom),
    [width, height, hudTop, hudBottom],
  );
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const framedDistance = useRef<number | null>(null);
  const hasMoved = useRef(false);
  const flight = useRef<Flight | null>(null);
  /** The point the camera looks at and turns around. Walking moves it across the grid. */
  const [focus] = useState(() => HOME_FOCUS.clone());
  /** Smoothed walking direction, so starting and stopping is not abrupt. */
  const stride = useRef({ right: 0, ahead: 0 });

  useLayoutEffect(() => {
    // Centre the grid between the HUD bars rather than in the full canvas.
    camera.setViewOffset(width, height, 0, -home.shiftY, width, height);
    if (framedDistance.current === null || !hasMoved.current) {
      focus.copy(HOME_FOCUS);
      controls.current?.target.copy(focus);
      moveCamera(camera, focus, home.distance, home.polar, home.azimuth);
    } else {
      // Rotating the phone keeps the child's angle and relative zoom.
      const current = readCamera(camera, focus);
      const radius = current.radius * (home.distance / framedDistance.current);
      moveCamera(camera, focus, radius, current.phi, current.theta);
    }
    framedDistance.current = home.distance;
    flight.current = null;
    invalidate();
  }, [camera, focus, height, home, invalidate, width]);

  const handledRequest = useRef(homeRequests);
  useEffect(() => {
    if (handledRequest.current === homeRequests) return;
    handledRequest.current = homeRequests;
    if (controls.current) {
      // An update without damping drops leftover spin, which would otherwise pull the view off Home.
      controls.current.enableDamping = false;
      controls.current.update();
      controls.current.enableDamping = true;
    }
    const from = readCamera(camera, focus);
    stride.current = { right: 0, ahead: 0 };
    flight.current = {
      start: performance.now(),
      focus: focus.clone(),
      radius: from.radius,
      polar: from.phi,
      azimuth: from.theta,
    };
    invalidate();
  }, [camera, focus, homeRequests, invalidate]);

  // Touching the canvas hands control straight back to the child.
  useEffect(() => {
    const takeOver = () => {
      flight.current = null;
      hasMoved.current = true;
    };
    canvas.addEventListener('pointerdown', takeOver);
    canvas.addEventListener('wheel', takeOver, { passive: true });
    return () => {
      canvas.removeEventListener('pointerdown', takeOver);
      canvas.removeEventListener('wheel', takeOver);
    };
  }, [canvas]);

  // Frames are only drawn on demand, so walking has to ask for the first one.
  useEffect(() => useViewStore.subscribe((now, before) => now.walk !== before.walk && invalidate()), [invalidate]);

  useFrame((_state, delta) => {
    const { walk } = useViewStore.getState();
    const isWalking = walk.right !== 0 || walk.ahead !== 0;
    const step = stride.current;
    if (!isWalking && Math.hypot(step.right, step.ahead) < 0.02) {
      step.right = step.ahead = 0;
      return;
    }
    if (isWalking) {
      flight.current = null;
      hasMoved.current = true;
    }
    // The first frame after a pause reports the whole pause, so cap it.
    const seconds = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-seconds * 14);
    step.right += (walk.right - step.right) * ease;
    step.ahead += (walk.ahead - step.ahead) * ease;

    const { radius, theta } = readCamera(camera, focus);
    const reach = walkSpeed(radius) * seconds;
    const next = walkFrom(focus, theta, { right: step.right * reach, ahead: step.ahead * reach });
    camera.position.x += next.x - focus.x;
    camera.position.z += next.z - focus.z;
    focus.set(next.x, focus.y, next.z);
    controls.current?.target.copy(focus);
    invalidate();
  });

  useFrame(() => {
    const from = flight.current;
    if (!from) return;
    const t = Math.min((performance.now() - from.start) / HOME_DURATION_MS, 1);
    const eased = 1 - (1 - t) ** 3;
    // Turn the short way round.
    const turn = Math.atan2(Math.sin(home.azimuth - from.azimuth), Math.cos(home.azimuth - from.azimuth));
    focus.lerpVectors(from.focus, HOME_FOCUS, eased);
    controls.current?.target.copy(focus);
    moveCamera(
      camera,
      focus,
      from.radius + (home.distance - from.radius) * eased,
      from.polar + (home.polar - from.polar) * eased,
      from.azimuth + turn * eased,
    );
    if (t === 1) {
      flight.current = null;
      hasMoved.current = false;
    }
    invalidate();
  });

  return (
    <OrbitControls
      ref={controls}
      target={HOME_FOCUS}
      enablePan={false}
      dampingFactor={0.15}
      rotateSpeed={0.7}
      minDistance={6}
      maxDistance={home.distance * 1.5}
      minPolarAngle={0.1}
      maxPolarAngle={Math.PI / 2 - 0.08}
    />
  );
}
