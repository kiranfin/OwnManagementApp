import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { NewsFeedId } from "../types";

type NewsSettingsState = {
  feed: NewsFeedId;
  setFeed: (feed: NewsFeedId) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

type NewsViewedState = {
  markViewed: (id: string) => void;
  viewed: Record<string, true>;
};

/** Stories the user has opened. Only kept until the app closes, so every start has fresh rings again. */
export const useNewsViewedStore = create<NewsViewedState>()((set) => ({
  markViewed: (id) => set((state) => (state.viewed[id] ? state : { viewed: { ...state.viewed, [id]: true } })),
  viewed: {}
}));

/** The feed chip picked last in the News module. Remembered across app starts. */
export const useNewsSettingsStore = create<NewsSettingsState>()(
  persist(
    (set) => ({
      feed: "top",
      setFeed: (feed) => set({ feed })
    }),
    {
      name: "news-settings",
      partialize: (state) => ({ feed: state.feed }),
      storage: createJSONStorage(() => storage)
    }
  )
);
