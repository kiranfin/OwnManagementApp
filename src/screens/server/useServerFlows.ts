import { useState } from "react";
import { Alert } from "react-native";
import { useServerActions } from "../../hooks/useServerActions";
import { BulkServiceItem } from "../../api/server.api";
import { ToastValue } from "../../components/ui/Toast";
import { DiscoveredService, MonitoredService, PendingConnect, ServerView } from "../../types";
import { addedLabel } from "../../utils/serverConnect";
import { BackendFormPrefill } from "../../components/server/BackendFormSheet";

type BackendForm = { key: number; open: boolean; prefill: BackendFormPrefill | null; service: MonitoredService | null };
type ServerForm = { key: number; open: boolean; server: ServerView | null };
type ConnectState = {
  /** Name and address of a started connection that is continued. */
  initial: { name: string; address: string } | null;
  /** New for every opening, so the sheet starts over and asks for a fresh command. */
  key: number;
  open: boolean;
  server: { id: string; name: string } | null;
};

/**
 * What the server page opens and how: the backend sheet and form, the server form and the connect sheet, with the
 * confirmations in between (removing, replacing a running agent). The page only draws what this hands back.
 */
export function useServerFlows(selectedId: string | null) {
  const actions = useServerActions();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [backend, setBackend] = useState<BackendForm>({ key: 0, open: false, prefill: null, service: null });
  const [serverForm, setServerForm] = useState<ServerForm>({ key: 0, open: false, server: null });
  const [connect, setConnect] = useState<ConnectState>({ initial: null, key: 0, open: false, server: null });
  const [toast, setToast] = useState<ToastValue | null>(null);
  const [formServerId, setFormServerId] = useState<string | null>(null);

  const openBackend = (service: MonitoredService | null, prefill: BackendFormPrefill | null = null) => {
    actions.resetTest();
    setDetailId(null);
    setFormServerId(service?.serverId ?? prefill?.serverId ?? selectedId);
    setBackend((current) => ({ key: current.key + 1, open: true, prefill, service }));
  };

  const openServer = (server: ServerView) => setServerForm((current) => ({ key: current.key + 1, open: true, server }));

  const startConnect = (server: { id: string; name: string } | null, initial: ConnectState["initial"] = null) =>
    setConnect((current) => ({ initial, key: current.key + 1, open: true, server }));

  /** The plus button (no server) or "Erneut verbinden". A running agent is only replaced after a confirmation. */
  const openConnect = (server: ServerView | null = null) => {
    const run = () => startConnect(server && { id: server.id, name: server.name });
    if (!server || server.agent.state !== "online") return run();
    Alert.alert("Erneut verbinden?", `Der Agent auf ${server.name} läuft gerade. Mit dem neuen Befehl wird er ersetzt, bis dahin läuft er weiter.`, [
      { style: "cancel", text: "Abbrechen" },
      { onPress: run, text: "Erneut verbinden" }
    ]);
  };

  /**
   * A waiting row. The command itself is not stored (only its hash), so this asks for a new one with the same name and
   * address, which replaces the old one.
   */
  const openPending = (pending: PendingConnect) => startConnect(null, { address: pending.address, name: pending.name });

  /** The picked backends of step 3. Afterwards the sheet closes and the page says how many were added. */
  const addBackends = (serverId: string, items: BulkServiceItem[], done: () => void) =>
    actions.addServices(serverId, items, (added) => {
      done();
      setToast({ id: Date.now(), text: addedLabel(added) });
    });

  /** "Eigene URL hinzufügen" in step 3: the sheet gives way to the backend form of that server. */
  const addCustomBackend = (serverId: string) => {
    setConnect((current) => ({ ...current, open: false }));
    openBackend(null, { healthUrl: "", name: "", serverId, source: "manual" });
  };

  const saveServer = (input: Parameters<typeof actions.updateServer>[1]) => {
    const edited = serverForm.server;
    if (edited) actions.updateServer(edited.id, input, () => setServerForm((current) => ({ ...current, open: false })));
  };

  const confirmRemoveServer = (server: ServerView, select: () => void) =>
    Alert.alert(`${server.name} entfernen?`, "Die Backends dieses Servers und ihr Verlauf werden mit gelöscht. Den Agent auf dem Server musst du selbst stoppen.", [
      { style: "cancel", text: "Abbrechen" },
      {
        onPress: () =>
          actions.removeServer(server.id, () => {
            setServerForm((current) => ({ ...current, open: false }));
            select();
          }),
        style: "destructive",
        text: "Entfernen"
      }
    ]);

  const confirmRemoveBackend = (service: MonitoredService) =>
    Alert.alert(`${service.name} entfernen?`, "Der Verlauf der Checks wird mit gelöscht.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => actions.removeService(service.id, () => setDetailId(null)), style: "destructive", text: "Entfernen" }
    ]);

  const adopt = (item: DiscoveredService, serverId: string) =>
    openBackend(null, { healthUrl: item.suggestedUrl, name: item.name, serverId, source: "discovered" });

  return {
    actions,
    adopt,
    addBackends,
    addCustomBackend,
    backend,
    closeBackend: () => setBackend((current) => ({ ...current, open: false })),
    closeDetail: () => setDetailId(null),
    closeServer: () => setServerForm((current) => ({ ...current, open: false })),
    closeConnect: () => setConnect((current) => ({ ...current, open: false })),
    confirmRemoveBackend,
    confirmRemoveServer,
    connect,
    detailId,
    formServerId,
    openBackend,
    openConnect,
    openPending,
    openDetail: (service: MonitoredService) => setDetailId(service.id),
    openServer,
    saveServer,
    serverForm,
    setFormServerId,
    setToast,
    toast
  };
}
