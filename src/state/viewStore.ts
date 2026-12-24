import { create } from 'zustand';

interface ViewState {
  /** Pixels covered by the HUD, so the camera can frame the grid between the bars. */
  hudTop: number;
  hudBottom: number;
  /** Incremented each time the Home button is pressed. */
  homeRequests: number;
  setHudInsets: (hudTop: number, hudBottom: number) => void;
  requestHome: () => void;
}

export const useViewStore = create<ViewState>()((set) => ({
  hudTop: 0,
  hudBottom: 0,
  homeRequests: 0,
  setHudInsets: (hudTop, hudBottom) => set({ hudTop, hudBottom }),
  requestHome: () => set((state) => ({ homeRequests: state.homeRequests + 1 })),
}));
