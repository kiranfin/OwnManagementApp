import { useQuery, useQueryClient } from "@tanstack/react-query";
import { serverApi } from "../api/server.api";
import { useAuthStore } from "../store/auth.store";
import { useLiveEvent, useLiveStatus } from "./useLive";
import { useFocusedPollInterval } from "./useScreenTimers";
import { ServerMetricRange, ServerOverview } from "../types";

// The agents report every few seconds, the backend stores one value a minute, polling more often brings nothing.
const OVERVIEW_POLL_MS = 30 * 1000;
// With the live socket up the backend pushes every change, the poll is only a safety net (a server that went quiet pushes nothing).
const OVERVIEW_LIVE_POLL_MS = 2 * 60 * 1000;
const METRICS_POLL_MS = 5 * 60 * 1000;
const METRICS_SHORT_POLL_MS = 60 * 1000;

function useToken() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  return { enabled: Boolean(token && userId), token: token ?? "" };
}

export type ServerOverviewEvent = { type: "server.overview"; overview: ServerOverview };

/**
 * Servers, backends and counts in one answer. It is the only source for the page, mutations and the live socket write
 * into it. While the socket is up the poll is slow, otherwise it stays at 30 seconds.
 */
export function useServerOverview() {
  const { enabled, token } = useToken();
  const queryClient = useQueryClient();
  const live = useLiveStatus();
  const pollInterval = useFocusedPollInterval(live ? OVERVIEW_LIVE_POLL_MS : OVERVIEW_POLL_MS);

  useLiveEvent<ServerOverviewEvent>("server.overview", (event) => queryClient.setQueryData(["server", "overview"], event.overview));

  return useQuery({
    enabled,
    queryFn: () => serverApi.overview(token),
    queryKey: ["server", "overview"],
    refetchInterval: pollInterval
  });
}

export function useServerMetrics(serverId: string | null, range: ServerMetricRange) {
  const { enabled, token } = useToken();
  const pollInterval = useFocusedPollInterval(range === "1h" ? METRICS_SHORT_POLL_MS : METRICS_POLL_MS);

  return useQuery({
    enabled: enabled && serverId !== null,
    // Keep the old chart visible while another range or server loads.
    placeholderData: (previous) => previous,
    queryFn: () => serverApi.metrics(token, serverId ?? "", range),
    queryKey: ["server", "metrics", serverId, range],
    refetchInterval: pollInterval
  });
}

/** Ports the agent of a server found on its machine. The agent scans on request, so this waits a few seconds. */
export function useDiscoveredServices(serverId: string | null, agentOnline: boolean) {
  const { enabled, token } = useToken();

  return useQuery({
    enabled: enabled && serverId !== null && agentOnline,
    queryFn: () => serverApi.discovered(token, serverId ?? ""),
    queryKey: ["server", "discovered", serverId],
    staleTime: 2 * 60 * 1000
  });
}
