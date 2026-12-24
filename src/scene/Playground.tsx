import { Canvas } from '@react-three/fiber';
import { Blocks } from './Blocks';
import { CameraRig } from './CameraRig';
import { CAMERA_FOV } from './framing';
import { Ground } from './Ground';
import { Interaction } from './Interaction';

const SKY = '#9bdcff';

/** Phones get a lower pixel ratio to save battery and stay cool. */
const isSmallOrTouch = window.matchMedia('(pointer: coarse), (max-width: 640px)').matches;

export function Playground() {
  return (
    <div className="playground">
      {/* frameloop="demand" draws only when something changes, which saves battery. */}
      <Canvas
        flat
        frameloop="demand"
        dpr={[1, isSmallOrTouch ? 1.5 : 2]}
        camera={{ fov: CAMERA_FOV, near: 0.5, far: 500 }}
      >
        <color attach="background" args={[SKY]} />
        <fog attach="fog" args={[SKY, 110, 280]} />
        <hemisphereLight args={['#ffffff', '#b8d8a0', 2.1]} />
        <directionalLight position={[10, 20, 14]} intensity={1.5} />
        <CameraRig />
        <Ground />
        <Blocks />
        <Interaction />
      </Canvas>
    </div>
  );
}
