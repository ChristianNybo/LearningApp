import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Spherical, Vector3, type PerspectiveCamera } from 'three';
import { useViewStore } from '../state/viewStore';
import { GUIDES } from '../blocks/guides';
import { fromKey } from '../state/grid';
import { guideOf, useGameStore } from '../state/gameStore';
import { useWorld } from '../state/world';
import { CAMERA_FOV, CAMERA_TARGET, computeHomeView } from './framing';
import { fly, readPose, setLens, type PoseFlight } from './pose';

const HOME_DURATION_MS = 450;
const NEAR = 0.5;
const offset = new Vector3();
const spherical = new Spherical();

function moveCamera(camera: PerspectiveCamera, target: Vector3, radius: number, polar: number, azimuth: number) {
  camera.position.setFromSphericalCoords(radius, polar, azimuth).add(target);
  camera.lookAt(target);
}

const readCamera = (camera: PerspectiveCamera, target: Vector3) =>
  spherical.setFromVector3(offset.copy(camera.position).sub(target));

interface Flight {
  start: number;
  from: { radius: number; polar: number; azimuth: number; target: Vector3 };
  to: { radius: number; polar: number; azimuth: number; target: Vector3 };
  isHome: boolean;
}

/** Orbit camera that looks at the whole grid from above. */
export function OverviewCamera() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const { width, height } = useThree((state) => state.size);
  const hudTop = useViewStore((state) => state.hudTop);
  const hudBottom = useViewStore((state) => state.hudBottom);
  const closeUp = useViewStore((state) => state.closeUp);
  const isTown = useGameStore((state) => state.isTown);
  const homeRequests = useViewStore((state) => state.homeRequests);

  const { minX, minZ, maxX, maxZ } = useWorld();
  const guide = useGameStore(guideOf);
  /** What Home shows: everything, or just the model while one is being built, so its blocks are easy to tap. */
  const frame = useMemo(() => {
    if (!guide) return { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, width: maxX - minX, depth: maxZ - minZ, height: 3 };
    const cells = Object.keys(GUIDES[guide]).map(fromKey);
    const [xs, zs] = [cells.map(({ x }) => x), cells.map(({ z }) => z)];
    const [left, right, back, front] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...zs), Math.max(...zs) + 1];
    const height = Math.max(...cells.map(({ y }) => y)) + 1;
    return { x: (left + right) / 2, z: (back + front) / 2, width: right - left + 2, depth: front - back + 2, height };
  }, [guide, minX, minZ, maxX, maxZ]);
  const target = useMemo(() => new Vector3(frame.x, CAMERA_TARGET[1], frame.z), [frame]);
  const home = useMemo(
    () => computeHomeView(width, height, hudTop, hudBottom, frame),
    [width, height, hudTop, hudBottom, frame],
  );
  /** Set while returning from walking mode. The orbit controls wait until it is done. */
  const arrival = useRef<PoseFlight | null>(null);
  const [isArriving, setIsArriving] = useState(false);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const framedDistance = useRef<number | null>(null);
  const hasMoved = useRef(false);
  const flight = useRef<Flight | null>(null);
  const framedGuide = useRef(guide);
  /** What the camera looks at. In the town it can be moved away from the middle. */
  const focus = useRef(() => controls.current?.target ?? target).current;

  useLayoutEffect(() => {
    const isReturning = framedDistance.current === null && camera.userData.hasOverview === true;
    const from = arrival.current?.from ?? readPose(camera);
    // Centre the grid between the HUD bars rather than in the full canvas.
    setLens(camera, width, height, CAMERA_FOV, home.shiftY);
    const isOnItsWay = flight.current?.isHome === true || framedGuide.current !== guide;
    if (framedDistance.current !== null && isOnItsWay) {
      // Glide to a model that is started, and back out when it is finished, also if the HUD changes meanwhile.
      const { radius, phi, theta } = readCamera(camera, focus());
      flight.current = {
        start: performance.now(),
        from: { radius, polar: phi, azimuth: theta, target: focus().clone() },
        to: { radius: home.distance, polar: home.polar, azimuth: home.azimuth, target },
        isHome: true,
      };
    } else if (framedDistance.current === null || !hasMoved.current) {
      moveCamera(camera, target, home.distance, home.polar, home.azimuth);
    } else {
      // Rotating the phone keeps the child's angle and relative zoom.
      const current = readCamera(camera, focus());
      const radius = current.radius * (home.distance / framedDistance.current);
      moveCamera(camera, focus(), radius, current.phi, current.theta);
    }
    if (!isOnItsWay) flight.current = null;
    framedDistance.current = home.distance;
    framedGuide.current = guide;
    if (isReturning || arrival.current) {
      arrival.current = { start: arrival.current?.start ?? performance.now(), from, to: readPose(camera) };
      fly(camera, width, height, arrival.current);
      setIsArriving(true);
    }
    camera.userData.hasOverview = true;
    invalidate();
  }, [camera, focus, guide, height, home, invalidate, target, width]);

  const flyTo = useRef((to: Flight['to'], isHome: boolean) => {
    if (controls.current) {
      // An update without damping drops leftover spin, which would otherwise pull the view off Home.
      controls.current.enableDamping = false;
      controls.current.update();
      controls.current.enableDamping = true;
    }
    const { radius, phi, theta } = readCamera(camera, focus());
    const from = { radius, polar: phi, azimuth: theta, target: focus().clone() };
    flight.current = { start: performance.now(), from, to, isHome };
    invalidate();
  }).current;

  const handledRequest = useRef(homeRequests);
  useEffect(() => {
    if (handledRequest.current === homeRequests) return;
    handledRequest.current = homeRequests;
    if (!arrival.current) flyTo({ radius: home.distance, polar: home.polar, azimuth: home.azimuth, target }, true);
  }, [flyTo, home, homeRequests, target]);

  const handledCloseUp = useRef(closeUp);
  useEffect(() => {
    if (!closeUp || handledCloseUp.current === closeUp) return;
    handledCloseUp.current = closeUp;
    if (arrival.current) return;
    // As close as a single plate would be, seen from the same side as now.
    const { distance } = computeHomeView(width, height, hudTop, hudBottom);
    const { phi, theta } = readCamera(camera, focus());
    const point = new Vector3(closeUp.x, target.y, closeUp.z);
    flyTo({ radius: distance, polar: phi, azimuth: theta, target: point }, false);
  }, [camera, closeUp, flyTo, focus, height, hudBottom, hudTop, target, width]);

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
    if (!flight.current) {
      // Moving the view with two fingers stops at the edge of the town.
      const at = focus();
      const [x, z] = [Math.min(maxX, Math.max(minX, at.x)), Math.min(maxZ, Math.max(minZ, at.z))];
      if (at === target || (x === at.x && z === at.z)) return;
      camera.position.x += x - at.x;
      camera.position.z += z - at.z;
      at.set(x, at.y, z);
      invalidate();
      return;
    }
    const { from, to, start, isHome } = flight.current;
    const t = Math.min((performance.now() - start) / HOME_DURATION_MS, 1);
    const eased = 1 - (1 - t) ** 3;
    // Turn the short way round.
    const turn = Math.atan2(Math.sin(to.azimuth - from.azimuth), Math.cos(to.azimuth - from.azimuth));
    const at = focus().lerpVectors(from.target, to.target, eased);
    moveCamera(
      camera,
      at,
      from.radius + (to.radius - from.radius) * eased,
      from.polar + (to.polar - from.polar) * eased,
      from.azimuth + turn * eased,
    );
    if (t === 1) {
      flight.current = null;
      hasMoved.current = !isHome;
    }
    invalidate();
  });

  if (isArriving) return null;
  return (
    <OrbitControls
      ref={controls}
      target={target}
      // Two fingers move the view over the town, and pinching zooms in where the fingers are.
      enablePan={isTown}
      screenSpacePanning={false}
      zoomToCursor={isTown}
      dampingFactor={0.15}
      rotateSpeed={0.7}
      minDistance={8}
      maxDistance={Math.max(home.distance, computeHomeView(width, height, hudTop, hudBottom).distance) * 1.5}
      minPolarAngle={0.1}
      maxPolarAngle={Math.PI / 2 - 0.08}
    />
  );
}
