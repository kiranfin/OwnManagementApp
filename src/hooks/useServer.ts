import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { serverApi, ServiceInput, ServiceTestInput, ServiceUpdate } from "../api/server.api";
import { useAuthStore } from "../store/auth.store";
import { useFocusedPollInterval } from "./useScreenTimers";
import { HealthCheckResult, MonitoredService, ServerMetricRange, ServerMetricType } from "../types";

// The backend checks every minute and caches Hetzner data for 1 to 30 minutes, polling more often brings nothing.
const SERVICES_POLL_MS = 30 * 1000;
const OVERVIEW_POLL_MS = 60 * 1000;
const METRICS_POLL_MS = 5 * 60 * 1000;

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

function useToken() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  return { enabled: Boolean(token && userId), token: token ?? "", userId };
}

/** Whether this account may see the server module (OWNER_EMAILS in the backend). */
export function useServerAccess() {
  const { enabled, token, userId } = useToken();

  return useQuery({
    enabled,
    queryFn: () => serverApi.access(token),
    queryKey: ["server", "access", userId],
    staleTime: 10 * 60 * 1000
  });
}

export function useServerOverview() {
  const { enabled, token } = useToken();
  const pollInterval = useFocusedPollInterval(OVERVIEW_POLL_MS);

  return useQuery({
    enabled,
    queryFn: () => serverApi.overview(token),
    queryKey: ["server", "overview"],
    refetchInterval: pollInterval
  });
}

export function useServerMetrics(type: ServerMetricType, range: ServerMetricRange, hetznerConfigured: boolean) {
  const { enabled, token } = useToken();
  const pollInterval = useFocusedPollInterval(range === "1h" ? OVERVIEW_POLL_MS : METRICS_POLL_MS);

  return useQuery({
    enabled: enabled && hetznerConfigured,
    // Keep the old chart visible while another range or metric loads.
    placeholderData: (previous) => previous,
    queryFn: () => serverApi.metrics(token, type, range),
    queryKey: ["server", "metrics", type, range],
    refetchInterval: pollInterval
  });
}

export function useMonitoredServices() {
  const { enabled, token } = useToken();
  const pollInterval = useFocusedPollInterval(SERVICES_POLL_MS);

  return useQuery({
    enabled,
    queryFn: () => serverApi.services(token),
    queryKey: ["server", "services"],
    refetchInterval: pollInterval
  });
}

export function useDiscoveredServices() {
  const { enabled, token } = useToken();

  return useQuery({
    enabled,
    queryFn: () => serverApi.discovered(token),
    queryKey: ["server", "discovered"],
    staleTime: 2 * 60 * 1000
  });
}

/** Mutations for the backend list. Every change refreshes all ["server", ...] queries. */
export function useServerActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["server"] });

  const create = useMutation<MonitoredService, Error, ServiceInput>({
    mutationFn: (input) => serverApi.createService(token, input),
    onError: (error) => Alert.alert("Backend konnte nicht gespeichert werden", errorMessage(error)),
    onSettled: refresh
  });

  const update = useMutation<MonitoredService, Error, { id: string; input: ServiceUpdate }>({
    mutationFn: ({ id, input }) => serverApi.updateService(token, id, input),
    onError: (error) => Alert.alert("Backend konnte nicht gespeichert werden", errorMessage(error)),
    onSettled: refresh
  });

  const remove = useMutation<{ success: true }, Error, string>({
    mutationFn: (id) => serverApi.removeService(token, id),
    onError: (error) => Alert.alert("Backend konnte nicht entfernt werden", errorMessage(error)),
    onSettled: refresh
  });

  const check = useMutation<MonitoredService, Error, string>({
    mutationFn: (id) => serverApi.checkService(token, id),
    onError: (error) => Alert.alert("Prüfen fehlgeschlagen", errorMessage(error)),
    onSettled: refresh
  });

  const dismiss = useMutation<{ success: true }, Error, string>({
    mutationFn: (key) => serverApi.dismiss(token, key),
    onError: (error) => Alert.alert("Konnte nicht ignoriert werden", errorMessage(error)),
    onSettled: refresh
  });

  const test = useMutation<HealthCheckResult, Error, ServiceTestInput>({
    mutationFn: (input) => serverApi.testService(token, input)
  });

  return {
    check: (id: string) => check.mutate(id),
    checking: check.isPending,
    create: (input: ServiceInput, onSuccess?: () => void) => create.mutate(input, { onSuccess: () => onSuccess?.() }),
    dismiss: (key: string) => dismiss.mutate(key),
    remove: (id: string, onSuccess?: () => void) => remove.mutate(id, { onSuccess: () => onSuccess?.() }),
    resetTest: test.reset,
    saving: create.isPending || update.isPending || remove.isPending,
    test: (input: ServiceTestInput) => test.mutate(input),
    testError: test.error,
    testResult: test.data ?? null,
    testing: test.isPending,
    update: (id: string, input: ServiceUpdate, onSuccess?: () => void) =>
      update.mutate({ id, input }, { onSuccess: () => onSuccess?.() })
  };
}
