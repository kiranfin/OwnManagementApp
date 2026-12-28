import { useQuery } from "@tanstack/react-query";
import { householdApi } from "../api/household.api";
import { useAuthStore } from "../store/auth.store";

/** Every household routine of the user, in the cache entry all screens share. */
export function useHouseholdTasks() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => householdApi.list(token),
    queryKey: ["household", userId]
  });
}
