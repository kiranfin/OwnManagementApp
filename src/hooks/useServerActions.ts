import { useMutation, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { BulkServiceItem, serverApi, ServerInput, ServiceInput, ServiceTestInput, ServiceUpdate } from "../api/server.api";
import { useAuthStore } from "../store/auth.store";
import { applyOptimistic, CacheSnapshot, restoreSnapshot } from "../utils/optimistic";
import { dropPending, dropServer, dropService, orderServers, putServer, putService } from "../utils/serverCache";
import { DiscoveredService, HealthCheckResult, MonitoredService, ServerOverview, ServerView } from "../types";
import { usePendingIds } from "./usePendingIds";

const OVERVIEW_KEY = ["server", "overview"];
const ADOPT_KEY = ["server", "adopt"] as const;

type Adoption = { item: DiscoveredService; serverId: string };

const adoptionKey = ({ item }: Adoption) => item.key;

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
  const fail = (title: string) => (error: Error) => showAlert(title, errorMessage(error));
  const withDone = (done?: () => void) => ({ onSuccess: () => done?.() });
  /**
   * A find that was dismissed or added is no find any more, so it leaves the list at once instead of before the next
   * scan. The snapshot puts it back when the request fails.
   */
  const forgetFind = (key: string, serverId: string) =>
    applyOptimistic<{ key: string }[]>(queryClient, { exact: true, queryKey: ["server", "discovered", serverId] }, (list) => list.filter((entry) => entry.key !== key));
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

  const dismiss = useMutation<{ success: true }, Error, { key: string; serverId: string }, { snapshot: CacheSnapshot }>({
    mutationFn: ({ key }) => serverApi.dismiss(token, key),
    onError: (error, _vars, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
      showAlert("Konnte nicht ignoriert werden", errorMessage(error));
    },
    onMutate: async ({ key, serverId }) => ({ snapshot: await forgetFind(key, serverId) })
  });

  // "Hinzufügen" on a find that can be added as it is: the find leaves the list at once, the backend appears in the
  // overview with the answer. Keyed per find (`adopting`), so a second tap on the same one is ignored.
  const adopt = useMutation<MonitoredService[], Error, Adoption, { snapshot: CacheSnapshot }>({
    mutationFn: ({ item, serverId }) => serverApi.addServices(token, serverId, [{ kind: item.kind, name: item.name, target: item.suggestedTarget }]),
    mutationKey: ADOPT_KEY,
    onError: (error, _vars, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
      showAlert("Backend konnte nicht hinzugefügt werden", errorMessage(error));
    },
    onMutate: async ({ item, serverId }) => ({ snapshot: await forgetFind(item.key, serverId) }),
    onSuccess: (services) => change((overview) => services.reduce((current, service) => putService(current, service), overview))
  });

  // The switch "Regelmäßig prüfen" moves at once, without waiting for the answer and without blocking other buttons.
  const toggleEnabled = useMutation<MonitoredService, Error, MonitoredService, { snapshot: CacheSnapshot }>({
    mutationFn: (service) => serverApi.updateService(token, service.id, { enabled: !service.enabled }),
    onError: (error, _service, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
      showAlert("Backend konnte nicht gespeichert werden", errorMessage(error));
    },
    onMutate: async (service) => ({
      snapshot: await applyOptimistic<ServerOverview>(queryClient, { exact: true, queryKey: OVERVIEW_KEY }, (overview) => putService(overview, { ...service, enabled: !service.enabled }))
    }),
    onSuccess: saveService
  });

  const adopting = usePendingIds(ADOPT_KEY, adoptionKey);

  const test = useMutation<HealthCheckResult, Error, ServiceTestInput>({
    mutationFn: (input) => serverApi.testService(token, input)
  });

  return {
    adopt: (serverId: string, item: DiscoveredService, onSuccess?: () => void) => adopt.mutate({ item, serverId }, withDone(onSuccess)),
    adopting,
    addServices: (serverId: string, items: BulkServiceItem[], onSuccess?: (added: number) => void) =>
      addServices.mutate({ items, serverId }, { onSuccess: (services) => onSuccess?.(services.length) }),
    cancelConnect: (connectId: string, onSuccess?: () => void) => cancelConnect.mutate(connectId, withDone(onSuccess)),
    cancelling: cancelConnect.isPending,
    check: (id: string) => check.mutate(id),
    checking: check.isPending,
    createService: (input: ServiceInput, onSuccess?: () => void) => createService.mutate(input, withDone(onSuccess)),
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
    toggleEnabled: (service: MonitoredService) => toggleEnabled.mutate(service),
    testError: test.error,
    testResult: test.data ?? null,
    testing: test.isPending,
    updateServer: (id: string, input: Partial<ServerInput>, onSuccess?: () => void) =>
      updateServer.mutate({ id, input }, withDone(onSuccess)),
    updateService: (id: string, input: ServiceUpdate, onSuccess?: () => void) =>
      updateService.mutate({ id, input }, withDone(onSuccess))
  };
}
