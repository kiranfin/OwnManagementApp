import { useIsFocused } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { householdsApi } from "../api/households.api";
import { useAuthStore } from "../store/auth.store";
import { userErrorMessage } from "../utils/errors";

const HOUSEHOLD_PAIR = 2;

/** The household of the signed in user (null when there is none) and whether they own it. */
export function useHousehold() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  const query = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => householdsApi.me(token ?? ""),
    queryKey: ["households", "me", userId]
  });

  const household = query.data ?? null;
  const me = household?.members.find((member) => member.id === userId);

  return { ...query, household, isOwner: me?.role === "OWNER" };
}

/** The household as the routine sheet needs it: whether there is one, the members and who the user is. */
export function useHouseholdPeople() {
  const userId = useAuthStore((state) => state.user?.id);
  const { household } = useHousehold();
  const members = household?.members ?? [];
  const me = members.find((member) => member.id === userId);

  return {
    // The "Zuständig" choice only exists between two people.
    canAssign: members.length === HOUSEHOLD_PAIR,
    inHousehold: Boolean(household),
    me: me ? { displayName: me.displayName, id: me.id } : null,
    members
  };
}

/** How often Einkauf and Haushalt ask the backend for changes of the other person while they are open. */
const SHARED_POLL_MS = 8000;

/**
 * `refetchInterval` for the shared screens: polls while the screen is focused and the user is in a household,
 * otherwise never. A hidden app does not poll (`refetchIntervalInBackground` stays off).
 */
export function useSharedPollInterval() {
  const { household } = useHousehold();
  const focused = useIsFocused();
  return household && focused ? SHARED_POLL_MS : false;
}

/** Everything a joined or left household changes: who sees which routines, markets and dashboard counts. */
const AFFECTED_ROOTS = ["households", "household", "shopping-lists", "dashboard"] as const;

/** Invite, join, leave and remove. Each success reloads what the membership decides in the background. */
export function useHouseholdActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();

  // Not returned: a mutation stays pending until what `onSuccess` returns has settled, and the reload of four lists
  // would keep "Verlassen" and "Entfernen" spinning although the backend already answered.
  const reload = () => {
    void Promise.all(AFFECTED_ROOTS.map((root) => queryClient.invalidateQueries({ queryKey: [root] })));
  };

  const createInvite = useMutation({
    mutationFn: () => householdsApi.createInvite(token),
    onError: (error) => showAlert("Code konnte nicht erstellt werden", userErrorMessage(error)),
    onSuccess: reload
  });

  const join = useMutation({
    mutationFn: (code: string) => householdsApi.join(token, code),
    onSuccess: reload
  });

  const leave = useMutation({
    mutationFn: () => householdsApi.leave(token),
    onError: (error) => showAlert("Haushalt konnte nicht verlassen werden", userErrorMessage(error)),
    onSuccess: reload
  });

  const removeMember = useMutation({
    mutationFn: (userId: string) => householdsApi.removeMember(token, userId),
    onError: (error) => showAlert("Mitglied konnte nicht entfernt werden", userErrorMessage(error)),
    onSuccess: reload
  });

  return { createInvite, join, leave, removeMember };
}
