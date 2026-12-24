import { create } from 'zustand';
import { STANDING, type WalkDirection } from './walk';

interface ViewState {
  /** Pixels covered by the HUD, so the camera can frame the grid between the bars. */
  hudTop: number;
  hudBottom: number;
  /** Incremented each time the Home button is pressed. */
  homeRequests: number;
  /** Where the child is walking right now. */
  walk: WalkDirection;
  setHudInsets: (hudTop: number, hudBottom: number) => void;
  requestHome: () => void;
  setWalk: (walk: WalkDirection) => void;
}

export const useViewStore = create<ViewState>()((set) => ({
  hudTop: 0,
  hudBottom: 0,
  homeRequests: 0,
  walk: STANDING,
  setHudInsets: (hudTop, hudBottom) => set({ hudTop, hudBottom }),
  requestHome: () => set((state) => ({ homeRequests: state.homeRequests + 1 })),
  setWalk: (walk) => set({ walk }),
}));
