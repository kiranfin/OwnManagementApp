import { create } from "zustand";
import type { BrushStatus } from "../../modules/toothbrush";
import { readBrushStatus } from "../health/toothbrush";

type BrushState = {
  /** True while the brush is being read. */
  fetching: boolean;
  /** Reads the state the native module keeps, after anything that may have changed it. */
  refresh: () => void;
  setFetching: (fetching: boolean) => void;
  /** Null without a connected brush. */
  status: BrushStatus | null;
};

/** The connected toothbrush as the screens see it. The native module is the one that keeps it. */
export const useBrushStore = create<BrushState>()((set) => ({
  fetching: false,
  refresh: () => set({ status: readBrushStatus() }),
  setFetching: (fetching) => set({ fetching }),
  status: readBrushStatus()
}));
