import { useViewStore } from '../state/viewStore';
import { useWorld } from '../state/world';
import { OverviewCamera } from './OverviewCamera';
import { WalkCamera } from './WalkCamera';

/** Each camera flies from wherever the other one left off. */
export function CameraRig() {
  const isWalkMode = useViewStore((state) => state.isWalkMode);
  const { minX, minZ, maxX, maxZ } = useWorld();
  // A new key lets the camera fly to the town, and to a town that has changed its size.
  return isWalkMode ? <WalkCamera /> : <OverviewCamera key={[minX, minZ, maxX, maxZ].join()} />;
}
