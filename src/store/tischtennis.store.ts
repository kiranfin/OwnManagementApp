import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { TischtennisCalendarTeam, TischtennisClub, TischtennisTeam } from "../types";

type TischtennisState = {
  /** Teams whose matches show up in the calendar, in the order they were switched on. */
  calendarTeams: TischtennisCalendarTeam[];
  clear: () => void;
  club: TischtennisClub | null;

  removeCalendarTeam: (id: string) => void;
  /** Swaps in re-matched teams, e.g. new ids after a season change. */
  replaceCalendarTeams: (teams: TischtennisCalendarTeam[]) => void;
  /** Adds a team to the calendar, or changes its color in place. */
  setCalendarTeam: (team: TischtennisCalendarTeam) => void;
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
      calendarTeams: [],
      clear: () => set({ calendarTeams: [], club: null, team: null }),
      club: null,
      removeCalendarTeam: (id) => set((state) => ({ calendarTeams: state.calendarTeams.filter((entry) => entry.id !== id) })),
      replaceCalendarTeams: (calendarTeams) => set({ calendarTeams }),
      // Only id, name and color: SecureStore values should stay below 2 KB.
      setCalendarTeam: ({ color, id, name }) =>
        set((state) => {
          const entry = { color, id, name };
          const known = state.calendarTeams.some((team) => team.id === id);
          return { calendarTeams: known ? state.calendarTeams.map((team) => (team.id === id ? entry : team)) : [...state.calendarTeams, entry] };
        }),
      // Teams belong to one club, so a new club starts without a team and with an empty calendar selection.
      setClub: (club) =>
        set((state) => {
          const same = state.club?.organization === club.organization && state.club.clubNumber === club.clubNumber;
          return { calendarTeams: same ? state.calendarTeams : [], club, team: null };
        }),
      setTeam: (team) => set({ team }),
      team: null
    }),
    {
      name: "tischtennis-settings",
      partialize: (state) => ({ calendarTeams: state.calendarTeams, club: state.club, team: state.team }),
      storage: createJSONStorage(() => storage)
    }
  )
);
