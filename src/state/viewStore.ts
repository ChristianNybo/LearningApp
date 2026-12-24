import { create } from 'zustand';
import { STANDING, type WalkDirection } from './walk';

interface ViewState {
  /** Pixels covered by the HUD, so the camera can frame the grid between the bars. */
  hudTop: number;
  hudBottom: number;
  /** Incremented each time the Home button is pressed. */
  homeRequests: number;
  /** True while walking around at eye level instead of seeing the grid from above. */
  isWalkMode: boolean;
  /** Where the child is walking right now. */
  walk: WalkDirection;
  setHudInsets: (hudTop: number, hudBottom: number) => void;
  /** Shows the whole grid. Also leaves walking mode. */
  requestHome: () => void;
  setWalkMode: (isWalkMode: boolean) => void;
  setWalk: (walk: WalkDirection) => void;
}

export const useViewStore = create<ViewState>()((set) => ({
  hudTop: 0,
  hudBottom: 0,
  homeRequests: 0,
  isWalkMode: false,
  walk: STANDING,
  setHudInsets: (hudTop, hudBottom) => set({ hudTop, hudBottom }),
  requestHome: () =>
    set((state) => ({ homeRequests: state.homeRequests + 1, isWalkMode: false, walk: STANDING })),
  setWalkMode: (isWalkMode) => set({ isWalkMode, walk: STANDING }),
  setWalk: (walk) => set({ walk }),
}));
