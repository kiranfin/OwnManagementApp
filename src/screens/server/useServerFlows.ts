import { useState } from "react";
import { Alert } from "react-native";
import { useServerActions } from "../../hooks/useServerActions";
import { AgentSetup, DiscoveredService, MonitoredService, ServerView } from "../../types";
import { BackendFormPrefill } from "../../components/server/BackendFormSheet";

type BackendForm = { key: number; open: boolean; prefill: BackendFormPrefill | null; service: MonitoredService | null };
type ServerForm = { key: number; open: boolean; server: ServerView | null };
type SetupState = { open: boolean; serverId: string | null; setup: AgentSetup | null };

/**
 * What the server page opens and how: the backend sheet and form, the server form and the agent setup, with the
 * confirmations in between (removing, replacing an agent key). The page only draws what this hands back.
 */
export function useServerFlows(selectedId: string | null) {
  const actions = useServerActions();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [backend, setBackend] = useState<BackendForm>({ key: 0, open: false, prefill: null, service: null });
  const [serverForm, setServerForm] = useState<ServerForm>({ key: 0, open: false, server: null });
  const [setupState, setSetupState] = useState<SetupState>({ open: false, serverId: null, setup: null });
  const [formServerId, setFormServerId] = useState<string | null>(null);

  const openBackend = (service: MonitoredService | null, prefill: BackendFormPrefill | null = null) => {
    actions.resetTest();
    setDetailId(null);
    setFormServerId(service?.serverId ?? prefill?.serverId ?? selectedId);
    setBackend((current) => ({ key: current.key + 1, open: true, prefill, service }));
  };

  const openServer = (server: ServerView | null) => setServerForm((current) => ({ key: current.key + 1, open: true, server }));

  const showSetup = (serverId: string, setup: AgentSetup | null) => setSetupState({ open: true, serverId, setup });

  const startSetup = (server: ServerView) => {
    const run = () => {
      showSetup(server.id, null);
      actions.rotateToken(server.id, (setup) => showSetup(server.id, setup));
    };
    if (server.agent.state !== "online") return run();
    Alert.alert("Neuen Schlüssel erstellen?", `Der Agent auf ${server.name} läuft gerade. Mit dem neuen Schlüssel wird der alte ungültig, der Agent muss dann neu installiert werden.`, [
      { style: "cancel", text: "Abbrechen" },
      { onPress: run, style: "destructive", text: "Neuen Schlüssel erstellen" }
    ]);
  };

  const saveServer = (input: Parameters<typeof actions.createServer>[0], select: (id: string) => void) => {
    const edited = serverForm.server;
    const close = () => setServerForm((current) => ({ ...current, open: false }));
    if (edited) return actions.updateServer(edited.id, input, close);
    actions.createServer(input, (created) => {
      close();
      select(created.server.id);
      showSetup(created.server.id, created);
    });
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
    backend,
    closeBackend: () => setBackend((current) => ({ ...current, open: false })),
    closeDetail: () => setDetailId(null),
    closeServer: () => setServerForm((current) => ({ ...current, open: false })),
    closeSetup: () => setSetupState((current) => ({ ...current, open: false })),
    confirmRemoveBackend,
    confirmRemoveServer,
    detailId,
    formServerId,
    openBackend,
    openDetail: (service: MonitoredService) => setDetailId(service.id),
    openServer,
    saveServer,
    serverForm,
    setFormServerId,
    setupState,
    startSetup
  };
}
