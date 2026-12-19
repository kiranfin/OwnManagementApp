import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Screen } from "../../components/layout/Screen";
import { AddChoiceSheet } from "../../components/server/AddChoiceSheet";
import { BackendGroups } from "../../components/server/BackendGroups";
import { NewFindsRow } from "../../components/server/NewFindsRow";
import { ServerEmptyState } from "../../components/server/ServerEmptyState";
import { ServerRows } from "../../components/server/ServerRows";
import { ServerStatusHero } from "../../components/server/ServerStatusHero";
import { IconButton } from "../../components/ui/IconButton";
import { Plus, Server } from "../../components/ui/icons";
import { NoticePanel } from "../../components/ui/NoticePanel";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useAllFinds } from "../../hooks/useAllFinds";
import { useLiveStatus } from "../../hooks/useLive";
import { useServerOverview } from "../../hooks/useServer";
import { ServerOverview } from "../../types";
import { formatAgo } from "../../utils/server";
import { ServerSheets } from "./ServerSheets";
import { useServerFlows } from "./useServerFlows";

type ServerScreenProps = { navigation?: { goBack(): void; navigate(route: "ServerDetail", params: { serverId: string }): void } };

function subtitle(overview: ServerOverview) {
  const { servers, summary } = overview;
  if (!servers.length) return "Noch kein Server verbunden";
  const gone = servers.find((server) => server.agent.state === "stale");
  const count = `${servers.length} Server`;
  if (gone) return `${count}, Agent auf ${gone.name} weg`;
  if (summary.offline) return `${count}, ${summary.online + summary.slow} von ${summary.total} Backends online`;
  if (!summary.total) return `${count}, keine Backends`;
  return `${count}, alles online${summary.slow ? `, ${summary.slow} mit Hinweis` : ""}`;
}

/**
 * Server overview: status hero, one row per server (each opens its own page), finds that wait, and the backends per
 * server. The plus asks what to add. Without a server the page offers to connect the first one.
 */
export function ServerScreen({ navigation }: ServerScreenProps) {
  const queryClient = useQueryClient();
  const overview = useServerOverview();
  const live = useLiveStatus();
  const flows = useServerFlows(null);
  const [adding, setAdding] = useState(false);
  const data = overview.data;
  const allFinds = useAllFinds(data?.servers ?? []);

  if (overview.isLoading) return <StateView title="Server wird geladen" type="loading" />;
  if (overview.isError || !data) {
    return <StateView actionLabel="Erneut versuchen" message={overview.error?.message} onAction={() => overview.refetch()} title="Server konnte nicht geladen werden" type="error" />;
  }

  const hasServers = data.servers.length > 0;
  const noAgentYet = hasServers && data.servers.every((server) => server.agent.state === "waiting");
  const openServer = (serverId: string) => navigation?.navigate("ServerDetail", { serverId });

  return (
    <>
      <Screen onRefresh={() => queryClient.invalidateQueries({ queryKey: ["server"] })}>
        <ScreenHeader
          actions={hasServers ? <IconButton accessibilityLabel="Hinzufügen" active icon={Plus} onPress={() => setAdding(true)} /> : undefined}
          live={live && hasServers}
          onBack={() => navigation?.goBack()}
          subtitle={hasServers ? subtitle(data) : undefined}
          title="Server"
        />

        {!hasServers ? (
          <ServerEmptyState onCancelPending={flows.cancelPending} onConnect={() => flows.openConnect()} onOpenPending={flows.openPending} pending={data.pending} />
        ) : (
          <>
            {noAgentYet ? (
              <NoticePanel
                actionLabel="Agent installieren"
                icon={Server}
                message="Auf dem Server läuft noch kein Agent. Er misst die Werte und prüft deine Backends."
                onAction={() => flows.openConnect(data.servers[0])}
                title="Noch kein Agent verbunden"
              />
            ) : (
              <ServerStatusHero overview={data} />
            )}

            <ServerRows onCancelPending={flows.cancelPending} onOpen={(server) => openServer(server.id)} onOpenPending={flows.openPending} pending={data.pending} servers={data.servers} />
            <NewFindsRow finds={allFinds.finds} onOpen={(server) => openServer(server.id)} />
            <BackendGroups onOpen={flows.openDetail} servers={data.servers} services={data.services} />
            <Text className="mx-1" tone="muted" variant="caption">{`Aktualisiert ${formatAgo(data.updatedAt)}, Daten von den Agents`}</Text>
          </>
        )}
      </Screen>

      <AddChoiceSheet
        onBackend={() => {
          setAdding(false);
          flows.openBackend(null, null);
        }}
        onClose={() => setAdding(false)}
        onServer={() => {
          setAdding(false);
          flows.openConnect();
        }}
        visible={adding}
      />
      <ServerSheets flows={flows} overview={data} />
    </>
  );
}
