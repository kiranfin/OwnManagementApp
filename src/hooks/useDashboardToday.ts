import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "../api/dashboard.api";
import { useAuthStore } from "../store/auth.store";

export function useDashboardToday() {
  const token = useAuthStore((state) => state.accessToken);

  return useQuery({
    enabled: Boolean(token),
    queryFn: () => dashboardApi.today(token ?? ""),
    queryKey: ["dashboard", "today"]
  });
}
