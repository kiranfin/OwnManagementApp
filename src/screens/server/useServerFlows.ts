import { useState } from "react";
import { Alert } from "react-native";
import { BulkServiceItem } from "../../api/server.api";
import { BackendFormPrefill } from "../../components/server/useBackendForm";
import { ToastValue } from "../../components/ui/Toast";
import { useServerActions } from "../../hooks/useServerActions";
import { DiscoveredService, MonitoredService, PendingConnect, ServerView } from "../../types";
import { canAddDirectly } from "../../utils/serviceText";
import { addedLabel } from "../../utils/serverConnect";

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

/** The agent may also report for another account: then it must keep running, so the text says not to stop it. */
export function removeServerText(server: ServerView): string {
  const lost = "Die Backends dieses Servers und ihr Verlauf werden mit gelöscht.";
  return server.agent.sharedWithOtherAccounts
    ? `${lost} Der Agent meldet auch an ein weiteres Konto, stoppe ihn nicht.`
    : `${lost} Den Agent auf dem Server musst du selbst stoppen.`;
}

export type ServerFlows = ReturnType<typeof useServerFlows>;

/**
 * What the server pages open and how: the backend sheet and form, the server form and the connect sheet, with the
 * confirmations in between (removing). `serverId` is the server a server page belongs to, the overview passes null.
 * The pages only draw what this hands back.
 */
export function useServerFlows(serverId: string | null) {
  const actions = useServerActions();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [backend, setBackend] = useState<BackendForm>({ key: 0, open: false, prefill: null, service: null });
  const [serverForm, setServerForm] = useState<ServerForm>({ key: 0, open: false, server: null });
  const [connect, setConnect] = useState<ConnectState>({ initial: null, key: 0, open: false, server: null });
  const [toast, setToast] = useState<ToastValue | null>(null);
  const [formServerId, setFormServerId] = useState<string | null>(null);

  const say = (text: string) => setToast({ id: Date.now(), text });

  const openBackend = (service: MonitoredService | null, prefill: BackendFormPrefill | null = null) => {
    actions.resetTest();
    setDetailId(null);
    setFormServerId(service?.serverId ?? prefill?.serverId ?? serverId);
    setBackend((current) => ({ key: current.key + 1, open: true, prefill, service }));
  };

  const openServer = (server: ServerView) => setServerForm((current) => ({ key: current.key + 1, open: true, server }));

  const startConnect = (server: { id: string; name: string } | null, initial: ConnectState["initial"] = null) =>
    setConnect((current) => ({ initial, key: current.key + 1, open: true, server }));

  const closeConnect = () => setConnect((current) => ({ ...current, open: false }));

  /** "Server" in the plus menu (no server given) or "Agent neu installieren" (a server). */
  const openConnect = (server: Pick<ServerView, "id" | "name"> | null = null) => startConnect(server && { id: server.id, name: server.name });

  /**
   * A waiting row. The command itself is not stored (only its hash), so this asks for a new one with the same name and
   * address, which replaces the old one.
   */
  const openPending = (pending: PendingConnect) => startConnect(null, { address: pending.address, name: pending.name });

  /** The x on a waiting row, or "Abbrechen" in the connect sheet: the command stops working and the row goes. */
  const cancelPending = (pending: PendingConnect) => actions.cancelConnect(pending.connectId);

  const cancelConnect = (connectId: string) =>
    actions.cancelConnect(connectId, () => {
      closeConnect();
      say("Verbindung abgebrochen");
    });

  /** The picked backends of step 3. Afterwards the sheet closes and the page says how many were added. */
  const addBackends = (serverId: string, items: BulkServiceItem[], done: () => void) =>
    actions.addServices(serverId, items, (added) => {
      done();
      say(addedLabel(added));
    });

  /** "Eigene URL hinzufügen" in step 3: the sheet gives way to the backend form of that server. */
  const addCustomBackend = (id: string) => {
    closeConnect();
    openBackend(null, { kind: "http", name: "", serverId: id, source: "manual", target: "" });
  };

  const saveServer = (input: Parameters<typeof actions.updateServer>[1]) => {
    const edited = serverForm.server;
    if (edited) actions.updateServer(edited.id, input, () => setServerForm((current) => ({ ...current, open: false })));
  };

  /** Asks first, then removes. `removed` runs afterwards (the server page goes back to the overview). */
  const confirmRemoveServer = (server: ServerView, removed: () => void) =>
    Alert.alert(`${server.name} entfernen?`, removeServerText(server), [
      { style: "cancel", text: "Abbrechen" },
      {
        onPress: () =>
          actions.removeServer(server.id, () => {
            setServerForm((current) => ({ ...current, open: false }));
            removed();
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

  /**
   * "Hinzufügen" on a find. A website with a real name and health route, a Minecraft server and a port are added right
   * away, anything else opens the form with what the agent found, so the owner can fix the name or the target first.
   */
  const adopt = (item: DiscoveredService, id: string) => {
    if (canAddDirectly(item)) {
      actions.adopt(id, item, () => say(addedLabel(1)));
      return;
    }
    openBackend(null, { kind: item.kind, name: item.name, serverId: id, source: "discovered", target: item.suggestedTarget });
  };

  return {
    actions,
    adopt,
    addBackends,
    addCustomBackend,
    backend,
    cancelConnect,
    cancelPending,
    closeBackend: () => setBackend((current) => ({ ...current, open: false })),
    closeConnect,
    closeDetail: () => setDetailId(null),
    closeServer: () => setServerForm((current) => ({ ...current, open: false })),
    confirmRemoveBackend,
    confirmRemoveServer,
    connect,
    detailId,
    formServerId,
    openBackend,
    openConnect,
    openDetail: (service: MonitoredService) => setDetailId(service.id),
    openPending,
    openServer,
    saveServer,
    serverForm,
    setFormServerId,
    setToast,
    toast
  };
}
