import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Spherical, Vector3, type PerspectiveCamera } from 'three';
import { useViewStore } from '../state/viewStore';
import { CAMERA_FOV, CAMERA_TARGET, computeHomeView } from './framing';
import { fly, readPose, setLens, type PoseFlight } from './pose';

const TARGET = new Vector3(...CAMERA_TARGET);
const HOME_DURATION_MS = 450;
const NEAR = 0.5;
const offset = new Vector3();
const spherical = new Spherical();

function moveCamera(camera: PerspectiveCamera, radius: number, polar: number, azimuth: number) {
  camera.position.setFromSphericalCoords(radius, polar, azimuth).add(TARGET);
  camera.lookAt(TARGET);
}

const readCamera = (camera: PerspectiveCamera) =>
  spherical.setFromVector3(offset.copy(camera.position).sub(TARGET));

/** Orbit camera that looks at the whole grid from above. */
export function OverviewCamera() {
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
  /** Set while returning from walking mode. The orbit controls wait until it is done. */
  const arrival = useRef<PoseFlight | null>(null);
  const [isArriving, setIsArriving] = useState(false);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const framedDistance = useRef<number | null>(null);
  const hasMoved = useRef(false);
  const flight = useRef<{ start: number; radius: number; polar: number; azimuth: number } | null>(null);

  useLayoutEffect(() => {
    const isReturning = framedDistance.current === null && camera.userData.hasOverview === true;
    const from = arrival.current?.from ?? readPose(camera);
    // Centre the grid between the HUD bars rather than in the full canvas.
    setLens(camera, width, height, CAMERA_FOV, home.shiftY);
    if (framedDistance.current === null || !hasMoved.current) {
      moveCamera(camera, home.distance, home.polar, home.azimuth);
    } else {
      // Rotating the phone keeps the child's angle and relative zoom.
      const current = readCamera(camera);
      const radius = current.radius * (home.distance / framedDistance.current);
      moveCamera(camera, radius, current.phi, current.theta);
    }
    framedDistance.current = home.distance;
    flight.current = null;
    if (isReturning || arrival.current) {
      arrival.current = { start: arrival.current?.start ?? performance.now(), from, to: readPose(camera) };
      fly(camera, width, height, arrival.current);
      setIsArriving(true);
    }
    camera.userData.hasOverview = true;
    invalidate();
  }, [camera, height, home, invalidate, width]);

  const handledRequest = useRef(homeRequests);
  useEffect(() => {
    if (handledRequest.current === homeRequests) return;
    handledRequest.current = homeRequests;
    if (arrival.current) return;
    if (controls.current) {
      // An update without damping drops leftover spin, which would otherwise pull the view off Home.
      controls.current.enableDamping = false;
      controls.current.update();
      controls.current.enableDamping = true;
    }
    const from = readCamera(camera);
    flight.current = { start: performance.now(), radius: from.radius, polar: from.phi, azimuth: from.theta };
    invalidate();
  }, [camera, homeRequests, invalidate]);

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

  useFrame(() => {
    if (!arrival.current) return;
    if (fly(camera, width, height, arrival.current)) {
      arrival.current = null;
      camera.near = NEAR;
      camera.updateProjectionMatrix();
      setIsArriving(false);
    }
    invalidate();
  });

  useFrame(() => {
    if (arrival.current) return;
    const from = flight.current;
    if (!from) return;
    const t = Math.min((performance.now() - from.start) / HOME_DURATION_MS, 1);
    const eased = 1 - (1 - t) ** 3;
    // Turn the short way round.
    const turn = Math.atan2(Math.sin(home.azimuth - from.azimuth), Math.cos(home.azimuth - from.azimuth));
    moveCamera(
      camera,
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

  if (isArriving) return null;
  return (
    <OrbitControls
      ref={controls}
      target={TARGET}
      enablePan={false}
      dampingFactor={0.15}
      rotateSpeed={0.7}
      minDistance={8}
      maxDistance={home.distance * 1.5}
      minPolarAngle={0.1}
      maxPolarAngle={Math.PI / 2 - 0.08}
    />
  );
}
