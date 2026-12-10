import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { TischtennisClub, TischtennisTeam } from "../types";

type TischtennisState = {
  clear: () => void;
  club: TischtennisClub | null;
  /** Optional: only this team's meetings are shown. */
  team: TischtennisTeam | null;
  setClub: (club: TischtennisClub) => void;
  setTeam: (team: TischtennisTeam | null) => void;
};

const storage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value)
};

/** The club (and optionally one team) of the Tischtennis module. Remembered across app starts. */
export const useTischtennisStore = create<TischtennisState>()(
  persist(
    (set) => ({
      clear: () => set({ club: null, team: null }),
      club: null,
      // A team belongs to one club, so a new club always starts without a team.
      setClub: (club) => set({ club, team: null }),
      setTeam: (team) => set({ team }),
      team: null
    }),
    {
      name: "tischtennis-settings",
      partialize: (state) => ({ club: state.club, team: state.team }),
      storage: createJSONStorage(() => storage)
    }
  )
);
