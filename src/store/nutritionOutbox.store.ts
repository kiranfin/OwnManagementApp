import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { enqueueNutritionOp, NutritionOp, remapNutritionId } from "../offline/nutritionOutbox";

type NutritionOutboxState = {
  /** Removes everything, used on logout. */
  clear: () => void;
  /** Adds a change of `userId`. Changes of another account that were still waiting are dropped. */
  enqueue: (userId: string, op: NutritionOp) => void;
  /** Drops the first operation after it was sent or given up. */
  finishFirst: () => void;
  hasHydrated: boolean;
  ops: NutritionOp[];
  /** Points waiting operations at the real id of something that was created offline. */
  remap: (tempId: string, realId: string) => void;
  /** True while the first operation is on its way, so nothing is folded into it. */
  sending: boolean;
  setHasHydrated: (hasHydrated: boolean) => void;
  setSending: (sending: boolean) => void;
  /** Account the operations belong to. */
  userId: string | null;
};

export const useNutritionOutboxStore = create<NutritionOutboxState>()(
  persist(
    (set) => ({
      clear: () => set({ ops: [], sending: false, userId: null }),
      enqueue: (userId, op) =>
        set((state) => {
          const own = state.userId === userId ? state.ops : [];
          const [first, ...rest] = own;
          const ops = state.sending && first ? [first, ...enqueueNutritionOp(rest, op)] : enqueueNutritionOp(own, op);
          return { ops, userId };
        }),
      finishFirst: () => set((state) => ({ ops: state.ops.slice(1) })),
      hasHydrated: false,
      ops: [],
      remap: (tempId, realId) => set((state) => ({ ops: remapNutritionId(state.ops, tempId, realId) })),
      sending: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setSending: (sending) => set({ sending }),
      userId: null
    }),
    {
      name: "nutrition-outbox",
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({ ops: state.ops, userId: state.userId }),
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
);
