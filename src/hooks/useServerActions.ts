import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { BulkServiceItem, serverApi, ServerInput, ServiceInput, ServiceTestInput, ServiceUpdate } from "../api/server.api";
import { useAuthStore } from "../store/auth.store";
import { dropPending, dropServer, dropService, orderServers, putServer, putService } from "../utils/serverCache";
import { HealthCheckResult, MonitoredService, ServerOverview, ServerView } from "../types";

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
  /** A find that was dismissed or added is no find any more, so it leaves the list before the next scan. */
  const forgetFind = (key: string, serverId: string) =>
    queryClient.setQueryData<{ key: string }[]>(["server", "discovered", serverId], (list) => list?.filter((entry) => entry.key !== key));
  const saveService = (service: MonitoredService) => change((overview) => putService(overview, service));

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

  const cancelConnect = useMutation<void, Error, string>({
    mutationFn: (connectId) => serverApi.cancelConnect(token, connectId),
    onError: fail("Verbindung konnte nicht abgebrochen werden"),
    onSuccess: (_result, connectId) => change((overview) => dropPending(overview, connectId))
  });

  const reorder = useMutation<{ success: true }, Error, string[]>({
    mutationFn: (ids) => serverApi.reorderServers(token, ids),
    onError: fail("Reihenfolge konnte nicht gespeichert werden"),
    onMutate: (ids) => change((overview) => orderServers(overview, ids)),
    onSettled: reload
  });

  const createService = useMutation<MonitoredService, Error, ServiceInput>({
    mutationFn: (input) => serverApi.createService(token, input),
    onError: fail("Backend konnte nicht gespeichert werden"),
    onSuccess: saveService
  });

  const addServices = useMutation<MonitoredService[], Error, { items: BulkServiceItem[]; serverId: string }>({
    mutationFn: ({ items, serverId }) => serverApi.addServices(token, serverId, items),
    onError: fail("Backends konnten nicht hinzugefügt werden"),
    onSuccess: (services) => change((overview) => services.reduce((current, service) => putService(current, service), overview))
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
    onSuccess: (_result, { key, serverId }) => forgetFind(key, serverId)
  });

  const test = useMutation<HealthCheckResult, Error, ServiceTestInput>({
    mutationFn: (input) => serverApi.testService(token, input)
  });

  return {
    addServices: (serverId: string, items: BulkServiceItem[], onSuccess?: (added: number) => void) =>
      addServices.mutate({ items, serverId }, { onSuccess: (services) => onSuccess?.(services.length) }),
    cancelConnect: (connectId: string, onSuccess?: () => void) => cancelConnect.mutate(connectId, withDone(onSuccess)),
    cancelling: cancelConnect.isPending,
    check: (id: string) => check.mutate(id),
    checking: check.isPending,
    createService: (input: ServiceInput, onSuccess?: () => void) => createService.mutate(input, withDone(onSuccess)),
    forgetFind,
    dismiss: (key: string, serverId: string) => dismiss.mutate({ key, serverId }),
    removeServer: (id: string, onSuccess?: () => void) => removeServer.mutate(id, withDone(onSuccess)),
    removeService: (id: string, onSuccess?: () => void) => removeService.mutate(id, withDone(onSuccess)),
    reorder: (ids: string[]) => reorder.mutate(ids),
    resetTest: test.reset,
    saving:
      updateServer.isPending ||
      removeServer.isPending ||
      createService.isPending ||
      addServices.isPending ||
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
