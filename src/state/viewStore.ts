import { create } from 'zustand';
import type { BlockType } from '../types';
import { STANDING, type WalkDirection } from './walk';

interface ViewState {
  /** Pixels covered by the HUD, so the camera can frame the grid between the bars. */
  hudTop: number;
  hudBottom: number;
  /** The last point that was too far away to build on. A new object for each request. */
  closeUp: { x: number; z: number } | null;
  /** Incremented each time the Home button is pressed. */
  homeRequests: number;
  /** True while walking around at eye level instead of seeing the grid from above. */
  isWalkMode: boolean;
  /** Where the child is walking right now. */
  walk: WalkDirection;
  /** The animal that was greeted last: its cell in the world, and when. */
  greeted: { key: string; type: BlockType; at: number; isSilent: boolean } | null;
  /** Makes an animal hop. Its name is said too, unless this is silent. */
  greet: (key: string, type: BlockType, isSilent?: boolean) => void;
  setHudInsets: (hudTop: number, hudBottom: number) => void;
  /** Shows the whole grid. Also leaves walking mode. */
  requestHome: () => void;
  /** Brings the camera closer to a point on the ground. */
  requestCloseUp: (x: number, z: number) => void;
  setWalkMode: (isWalkMode: boolean) => void;
  setWalk: (walk: WalkDirection) => void;
}

export const useViewStore = create<ViewState>()((set) => ({
  hudTop: 0,
  hudBottom: 0,
  homeRequests: 0,
  isWalkMode: false,
  closeUp: null,
  walk: STANDING,
  greeted: null,
  greet: (key, type, isSilent = false) => set({ greeted: { key, type, at: performance.now(), isSilent } }),
  setHudInsets: (hudTop, hudBottom) => set({ hudTop, hudBottom }),
  requestHome: () =>
    set((state) => ({ homeRequests: state.homeRequests + 1, isWalkMode: false, walk: STANDING })),
  setWalkMode: (isWalkMode) => set({ isWalkMode, walk: STANDING }),
  requestCloseUp: (x, z) => set({ closeUp: { x, z } }),
  setWalk: (walk) => set({ walk }),
}));
