import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { BackendDetailSheet } from "../../components/server/BackendDetailSheet";
import { BackendFormSheet } from "../../components/server/BackendFormSheet";
import { BackendGroups } from "../../components/server/BackendGroups";
import { ConnectPanel } from "../../components/server/ConnectPanel";
import { ConnectSheet } from "../../components/server/ConnectSheet";
import { ServerDetails } from "../../components/server/ServerDetails";
import { ServerFormSheet } from "../../components/server/ServerFormSheet";
import { ServerRows } from "../../components/server/ServerRows";
import { ServerStatusHero } from "../../components/server/ServerStatusHero";
import { Fab } from "../../components/ui/Fab";
import { IconButton } from "../../components/ui/IconButton";
import { Plus, RefreshCw, Server } from "../../components/ui/icons";
import { NoticePanel } from "../../components/ui/NoticePanel";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useDiscoveredServices, useServerOverview } from "../../hooks/useServer";
import { useTokens } from "../../theme/useTokens";
import { ServerOverview } from "../../types";
import { formatAgo } from "../../utils/server";
import { useServerFlows } from "./useServerFlows";

function subtitle(overview: ServerOverview) {
  const { servers, summary } = overview;
  if (!servers.length) return "Noch kein Server verbunden";
  const gone = servers.find((server) => server.agent.state === "stale");
  const count = `${servers.length} Server`;
  if (gone) return `${count}, Agent auf ${gone.name} weg`;
  if (summary.offline) return `${count}, ${summary.online + summary.slow} von ${summary.total} Backends online`;
  if (!summary.total) return `${count}, keine Backends`;
  return `${count}, alles online${summary.slow ? `, ${summary.slow} langsam` : ""}`;
}

/** Server: status hero, one row per server, the backends per server and the details of the selected one. Without a server the page is the command that connects the first one. */
export function ServerScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const tokens = useTokens();
  const queryClient = useQueryClient();
  const overview = useServerOverview();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const data = overview.data;
  const selected = data?.servers.find((server) => server.id === pickedId) ?? data?.servers[0] ?? null;
  const flows = useServerFlows(selected?.id ?? null);
  const { actions } = flows;
  const found = useDiscoveredServices(selected?.id ?? null, selected?.agent.state === "online");
  const formFound = useDiscoveredServices(flows.formServerId, flows.formServerId === selected?.id && selected?.agent.state === "online");

  if (overview.isLoading) return <StateView title="Server wird geladen" type="loading" />;
  if (overview.isError || !data) {
    return <StateView actionLabel="Erneut versuchen" message={overview.error?.message} onAction={() => overview.refetch()} title="Server konnte nicht geladen werden" type="error" />;
  }

  const detail = data.services.find((service) => service.id === flows.detailId) ?? null;
  const noAgentYet = data.servers.length > 0 && data.servers.every((server) => server.agent.state === "waiting");
  const select = (id: string | null) => setPickedId(id);

  return (
    <>
      <View className="flex-1">
        <Screen fab>
          <ScreenHeader
            actions={
              <>
                <IconButton accessibilityLabel="Aktualisieren" active={overview.isFetching} icon={RefreshCw} onPress={() => void queryClient.invalidateQueries({ queryKey: ["server"] })} />
                <IconButton accessibilityLabel="Server verbinden" icon={Plus} onPress={() => flows.openConnect()} />
              </>
            }
            onBack={() => navigation?.goBack()}
            subtitle={subtitle(data)}
            title="Server"
          />

          {!selected ? (
            <View className="gap-4 rounded-lg border border-line bg-surface p-4">
              <View className="flex-row items-center gap-2.5">
                <Server color={tokens.accentText} size={22} />
                <Text variant="h5">Server verbinden</Text>
              </View>
              <ConnectPanel onConnected={(server) => select(server.id)} />
            </View>
          ) : (
            <>
              {noAgentYet ? (
                <NoticePanel actionLabel="Neu verbinden" icon={Server} message="Auf dem Server läuft noch kein Agent. Er misst die Werte und prüft deine Backends." onAction={() => flows.openConnect(selected)} title="Noch kein Agent verbunden" />
              ) : (
                <ServerStatusHero overview={data} />
              )}

              <ServerRows onSelect={select} selectedId={selected.id} servers={data.servers} />
              <BackendGroups onOpen={flows.openDetail} servers={data.servers} services={data.services} />
              <ServerDetails
                discovered={found.data ?? []}
                onAdopt={(item) => flows.adopt(item, selected.id)}
                onDismiss={(item) => actions.dismiss(item.key, selected.id)}
                onEdit={() => flows.openServer(selected)}
                onReconnect={() => flows.openConnect(selected)}
                server={selected}
              />
              <Text className="mx-1" tone="muted" variant="caption">{`Aktualisiert ${formatAgo(data.updatedAt)}, Daten von den Agents`}</Text>
            </>
          )}
        </Screen>

        {selected ? (
          <View className="absolute inset-x-4 bottom-4">
            <Fab label="Backend" onPress={() => flows.openBackend(null)} />
          </View>
        ) : null}
      </View>

      <BackendDetailSheet
        checking={actions.checking}
        onCheck={() => detail && actions.check(detail.id)}
        onClose={flows.closeDetail}
        onEdit={() => detail && flows.openBackend(detail)}
        onRemove={() => detail && flows.confirmRemoveBackend(detail)}
        onTogglePause={() => detail && actions.updateService(detail.id, { enabled: !detail.enabled })}
        saving={actions.saving}
        server={data.servers.find((server) => server.id === detail?.serverId) ?? null}
        service={detail}
        visible={Boolean(detail)}
      />

      <BackendFormSheet
        defaultServerId={flows.formServerId ?? selected?.id ?? ""}
        discovered={formFound.data ?? []}
        key={`backend-${flows.backend.key}`}
        onClose={flows.closeBackend}
        onSave={(input) => {
          if (flows.backend.service) {
            const { source: _source, ...update } = input;
            actions.updateService(flows.backend.service.id, update, flows.closeBackend);
            return;
          }
          actions.createService(input, flows.closeBackend);
        }}
        onServerChange={flows.setFormServerId}
        onTest={actions.test}
        prefill={flows.backend.prefill}
        saving={actions.saving}
        servers={data.servers}
        service={flows.backend.service}
        testError={actions.testError}
        testResult={actions.testResult}
        testing={actions.testing}
        visible={flows.backend.open}
      />

      {flows.serverForm.server ? (
        <ServerFormSheet
          key={`server-${flows.serverForm.key}`}
          onClose={flows.closeServer}
          onRemove={() => flows.serverForm.server && flows.confirmRemoveServer(flows.serverForm.server, () => select(null))}
          onSave={flows.saveServer}
          saving={actions.saving}
          server={flows.serverForm.server}
          visible={flows.serverForm.open}
        />
      ) : null}

      <ConnectSheet onClose={flows.closeConnect} onConnected={(server) => select(server.id)} server={flows.connect.server} visible={flows.connect.open} />
    </>
  );
}
