import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { serverApi, ServerInput, ServiceInput, ServiceTestInput, ServiceUpdate } from "../api/server.api";
import { useAuthStore } from "../store/auth.store";
import { dropServer, dropService, orderServers, putServer, putService } from "../utils/serverCache";
import { AgentSetup, HealthCheckResult, MonitoredService, ServerCreated, ServerOverview, ServerView } from "../types";

const OVERVIEW_KEY = ["server", "overview"];

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Fehler";
}

/**
 * Mutations of the server page. Every answer of the backend is written into the overview cache (with the counts worked
 * out again), so the page changes at once and nothing reloads. A failure shows a German alert.
 */
export function useServerActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();

  const change = (apply: (overview: ServerOverview) => ServerOverview) =>
    queryClient.setQueryData<ServerOverview>(OVERVIEW_KEY, (overview) => (overview ? apply(overview) : overview));
  const reload = () => queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY });
  const fail = (title: string) => (error: Error) => Alert.alert(title, errorMessage(error));
  const withDone = (done?: () => void) => ({ onSuccess: () => done?.() });
  const saveService = (service: MonitoredService) => change((overview) => putService(overview, service));

  const createServer = useMutation<ServerCreated, Error, ServerInput>({
    mutationFn: (input) => serverApi.createServer(token, input),
    onError: fail("Server konnte nicht gespeichert werden"),
    onSuccess: ({ server }) => change((overview) => putServer(overview, server))
  });

  const updateServer = useMutation<ServerView, Error, { id: string; input: Partial<ServerInput> }>({
    mutationFn: ({ id, input }) => serverApi.updateServer(token, id, input),
    onError: fail("Server konnte nicht gespeichert werden"),
    onSuccess: (server) => change((overview) => putServer(overview, server))
  });

  const removeServer = useMutation<{ success: true }, Error, string>({
    mutationFn: (id) => serverApi.removeServer(token, id),
    onError: fail("Server konnte nicht entfernt werden"),
    onSuccess: (_result, id) => change((overview) => dropServer(overview, id))
  });

  const reorder = useMutation<{ success: true }, Error, string[]>({
    mutationFn: (ids) => serverApi.reorderServers(token, ids),
    onError: fail("Reihenfolge konnte nicht gespeichert werden"),
    onMutate: (ids) => change((overview) => orderServers(overview, ids)),
    onSettled: reload
  });

  const rotateToken = useMutation<AgentSetup, Error, string>({
    mutationFn: (id) => serverApi.rotateToken(token, id),
    onError: fail("Neuer Schlüssel konnte nicht erstellt werden"),
    // The old agent is locked out now, so the state of the server changes.
    onSuccess: reload
  });

  const createService = useMutation<MonitoredService, Error, ServiceInput>({
    mutationFn: (input) => serverApi.createService(token, input),
    onError: fail("Backend konnte nicht gespeichert werden"),
    onSuccess: saveService
  });

  const updateService = useMutation<MonitoredService, Error, { id: string; input: ServiceUpdate }>({
    mutationFn: ({ id, input }) => serverApi.updateService(token, id, input),
    onError: fail("Backend konnte nicht gespeichert werden"),
    onSuccess: saveService
  });

  const removeService = useMutation<{ success: true }, Error, string>({
    mutationFn: (id) => serverApi.removeService(token, id),
    onError: fail("Backend konnte nicht entfernt werden"),
    onSuccess: (_result, id) => change((overview) => dropService(overview, id))
  });

  const check = useMutation<MonitoredService, Error, string>({
    mutationFn: (id) => serverApi.checkService(token, id),
    onError: fail("Prüfen fehlgeschlagen"),
    onSuccess: saveService
  });

  const dismiss = useMutation<{ success: true }, Error, { key: string; serverId: string }>({
    mutationFn: ({ key }) => serverApi.dismiss(token, key),
    onError: fail("Konnte nicht ignoriert werden"),
    onSuccess: (_result, { key, serverId }) =>
      queryClient.setQueryData<{ key: string }[]>(["server", "discovered", serverId], (list) => list?.filter((entry) => entry.key !== key))
  });

  const test = useMutation<HealthCheckResult, Error, ServiceTestInput>({
    mutationFn: (input) => serverApi.testService(token, input)
  });

  return {
    check: (id: string) => check.mutate(id),
    checking: check.isPending,
    createServer: (input: ServerInput, onSuccess?: (created: ServerCreated) => void) =>
      createServer.mutate(input, { onSuccess: (created) => onSuccess?.(created) }),
    createService: (input: ServiceInput, onSuccess?: () => void) => createService.mutate(input, withDone(onSuccess)),
    dismiss: (key: string, serverId: string) => dismiss.mutate({ key, serverId }),
    removeServer: (id: string, onSuccess?: () => void) => removeServer.mutate(id, withDone(onSuccess)),
    removeService: (id: string, onSuccess?: () => void) => removeService.mutate(id, withDone(onSuccess)),
    reorder: (ids: string[]) => reorder.mutate(ids),
    resetTest: test.reset,
    rotateToken: (id: string, onSuccess?: (setup: AgentSetup) => void) =>
      rotateToken.mutate(id, { onSuccess: (setup) => onSuccess?.(setup) }),
    saving:
      createServer.isPending ||
      updateServer.isPending ||
      removeServer.isPending ||
      rotateToken.isPending ||
      createService.isPending ||
      updateService.isPending ||
      removeService.isPending,
    test: (input: ServiceTestInput) => test.mutate(input),
    testError: test.error,
    testResult: test.data ?? null,
    testing: test.isPending,
    updateServer: (id: string, input: Partial<ServerInput>, onSuccess?: () => void) =>
      updateServer.mutate({ id, input }, withDone(onSuccess)),
    updateService: (id: string, input: ServiceUpdate, onSuccess?: () => void) =>
      updateService.mutate({ id, input }, withDone(onSuccess))
  };
}
