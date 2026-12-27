import { Canvas } from '@react-three/fiber';
import { Blocks } from './Blocks';
import { CameraRig } from './CameraRig';
import { CAMERA_FOV } from './framing';
import { Ground } from './Ground';
import { GRID_SIZE } from '../state/grid';
import { useWorld } from '../state/world';
import { Eggs } from './Eggs';
import { Ghosts } from './Ghosts';
import { HungerBubbles } from './HungerBubbles';
import { Interaction } from './Interaction';

const SKY = '#9bdcff';

/** Phones get a lower pixel ratio to save battery and stay cool. */
const isSmallOrTouch = window.matchMedia('(pointer: coarse), (max-width: 640px)').matches;

/** Hides the edge of the world. Starts farther away around a town, which is seen from a greater distance. */
function Haze() {
  const { minX, minZ, maxX, maxZ } = useWorld();
  const scale = Math.max(maxX - minX, maxZ - minZ) / GRID_SIZE;
  return <fog key={scale} attach="fog" args={[SKY, 110 * scale, 280 * scale]} />;
}

export function Playground() {
  return (
    <div className="playground">
      {/* frameloop="demand" draws only when something changes, which saves battery. Animals ask for more frames, see Heartbeat. */}
      <Canvas
        flat
        frameloop="demand"
        dpr={[1, isSmallOrTouch ? 1.5 : 2]}
        camera={{ fov: CAMERA_FOV, near: 0.5, far: 3000 }}
      >
        <color attach="background" args={[SKY]} />
        <Haze />
        <hemisphereLight args={['#ffffff', '#b8d8a0', 2.1]} />
        <directionalLight position={[10, 20, 14]} intensity={1.5} />
        <CameraRig />
        <Ground />
        <Blocks />
        <Ghosts />
        <Eggs />
        <HungerBubbles />
        <Interaction />
      </Canvas>
    </div>
  );
}
