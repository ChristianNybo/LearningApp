import { useViewStore } from '../state/viewStore';
import { OverviewCamera } from './OverviewCamera';
import { WalkCamera } from './WalkCamera';

/** Each camera flies from wherever the other one left off. */
export function CameraRig() {
  const isWalkMode = useViewStore((state) => state.isWalkMode);
  return isWalkMode ? <WalkCamera /> : <OverviewCamera />;
}
