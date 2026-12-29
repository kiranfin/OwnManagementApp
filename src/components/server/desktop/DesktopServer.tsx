import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useAllFinds } from "../../../hooks/useAllFinds";
import { useLiveStatus } from "../../../hooks/useLive";
import { useDiscoveredServices, useServerOverview } from "../../../hooks/useServer";
import { ServerSheets } from "../../../screens/server/ServerSheets";
import { useServerFlows } from "../../../screens/server/useServerFlows";
import { Screen } from "../../layout/Screen";
import { IconButton } from "../../ui/IconButton";
import { Pencil, Plus, Server } from "../../ui/icons";
import { NoticePanel } from "../../ui/NoticePanel";
import { StateView } from "../../ui/StateView";
import { Text } from "../../ui/Text";
import { formatAgo, serverStateLine } from "../../../utils/server";
import { AddChoiceSheet } from "../AddChoiceSheet";
import { AgentCard, AgentNotice } from "../AgentCards";
import { DiscoveredList } from "../DiscoveredList";
import { NewFindsRow } from "../NewFindsRow";
import { PendingRow } from "../PendingRow";
import { ServerBackends } from "../ServerBackends";
import { ServerChart } from "../ServerChart";
import { ServerEmptyState } from "../ServerEmptyState";
import { ServerFactsCard } from "../ServerFactsCard";
import { ServerFormSheet } from "../ServerFormSheet";
import { ServerTag } from "../ServerRows";
import { ServerStatusHero } from "../ServerStatusHero";
import { UsageMeters } from "../UsageMeters";
import { ServerListItem } from "./ServerListItem";

const DETAIL_MAX_WIDTH = 900;

/**
 * Server in the Windows app: the state of all servers and their list on the left, the page of the selected one beside it.
 * `initialServerId` is for links that point at one server.
 */
export function DesktopServer({ initialServerId }: { initialServerId?: string }) {
  const queryClient = useQueryClient();
  const overview = useServerOverview();
  const live = useLiveStatus();
  const [pickedId, setPickedId] = useState<string | null>(initialServerId ?? null);
  const [adding, setAdding] = useState(false);
  const data = overview.data;
  // A server that was removed gives its place to the first one of the list.
  const server = data?.servers.find((entry) => entry.id === pickedId) ?? data?.servers[0] ?? null;
  const serverId = server?.id ?? null;
  const flows = useServerFlows(serverId);
  const found = useDiscoveredServices(serverId, server?.agent.state === "online");
  const allFinds = useAllFinds(data?.servers ?? []);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["server"] });

  if (overview.isLoading) return <StateView title="Server wird geladen" type="loading" />;
  if (!data) {
    return <StateView actionLabel="Erneut versuchen" message={overview.error?.message} onAction={() => overview.refetch()} title="Server konnte nicht geladen werden" type="error" />;
  }

  if (!server) {
    return (
      <>
        <Screen onRefresh={refresh}>
          <ServerEmptyState onCancelPending={flows.cancelPending} onConnect={() => flows.openConnect()} onOpenPending={flows.openPending} pending={data.pending} />
        </Screen>
        <ServerSheets flows={flows} overview={data} />
      </>
    );
  }

  const { actions } = flows;
  const services = data.services.filter((service) => service.serverId === server.id);
  const noAgentYet = data.servers.every((entry) => entry.agent.state === "waiting");
  const reinstall = () => flows.openConnect(server);
  const stale = server.agent.state !== "online";

  return (
    <>
      <Screen columnWidth="100%" inset={false} onRefresh={refresh} scroll={false}>
        <View className="flex-1 flex-row">
          <View className="w-[320px] border-r border-line">
            <View className="flex-row items-center justify-between pb-3 pl-5 pr-3 pt-5">
              <Text accessibilityRole="header" variant="h2">
                Server
              </Text>
              <IconButton accessibilityLabel="Server oder Backend hinzufügen" icon={Plus} onPress={() => setAdding(true)} tone="plain" />
            </View>
            <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 pb-4">
              {noAgentYet ? (
                <NoticePanel actionLabel="Agent installieren" icon={Server} message="Er misst die Werte und prüft deine Backends." onAction={() => flows.openConnect(data.servers[0])} title="Noch kein Agent verbunden" />
              ) : (
                <ServerStatusHero overview={data} />
              )}
              <View className="overflow-hidden rounded-md border border-line bg-surface">
                {data.servers.map((entry, index) => (
                  <ServerListItem first={index === 0} key={entry.id} onPress={() => setPickedId(entry.id)} selected={entry.id === server.id} server={entry} />
                ))}
                {data.pending.length ? (
                  <View className="px-3.5">
                    {data.pending.map((entry) => (
                      <PendingRow divided key={entry.connectId} onCancel={flows.cancelPending} onOpen={flows.openPending} pending={entry} />
                    ))}
                  </View>
                ) : null}
              </View>
              <NewFindsRow finds={allFinds.finds} onOpen={(entry) => setPickedId(entry.id)} />
              <Text className="mx-1" tone="muted" variant="caption">{`Aktualisiert ${formatAgo(data.updatedAt)}${live ? ", live" : ""}`}</Text>
            </ScrollView>
          </View>

          <ScrollView className="min-w-0 flex-1" key={server.id}>
            <View className="gap-4 px-7 py-5" style={{ alignSelf: "center", maxWidth: DETAIL_MAX_WIDTH, width: "100%" }}>
              <View className="min-h-11 flex-row items-center gap-3">
                <ServerTag server={server} size={36} />
                <View className="min-w-0 flex-1">
                  <Text accessibilityRole="header" numberOfLines={1} variant="h2">
                    {server.name}
                  </Text>
                  <Text numberOfLines={1} tone="muted" variant="bodyS">
                    {serverStateLine(server)}
                  </Text>
                </View>
                <IconButton accessibilityLabel="Server bearbeiten" icon={Pencil} onPress={() => flows.openServer(server)} tone="sunken" />
              </View>

              <AgentNotice onReinstall={reinstall} server={server} />

              {server.live || !stale ? (
                <View className="gap-4 rounded-md border border-line bg-surface p-4" style={{ opacity: stale ? 0.6 : 1 }}>
                  <UsageMeters server={server} />
                  <ServerChart serverId={server.id} />
                </View>
              ) : null}

              {server.agent.state === "online" ? (
                <DiscoveredList busyKeys={actions.adopting} items={found.data ?? []} onAdopt={(item) => flows.adopt(item, server.id)} onDismiss={(item) => actions.dismiss(item.key, server.id)} />
              ) : null}

              <ServerBackends onAdd={() => flows.openBackend(null, null)} onOpen={flows.openDetail} services={services} />
              <ServerFactsCard server={server} />
              <AgentCard onReinstall={reinstall} server={server} />
            </View>
          </ScrollView>
        </View>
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
      {flows.serverForm.server ? (
        <ServerFormSheet
          key={`server-${flows.serverForm.key}`}
          onClose={flows.closeServer}
          onRemove={() => flows.serverForm.server && flows.confirmRemoveServer(flows.serverForm.server, () => setPickedId(null))}
          onSave={flows.saveServer}
          saving={actions.saving}
          server={flows.serverForm.server}
          visible={flows.serverForm.open}
        />
      ) : null}
      <ServerSheets flows={flows} overview={data} />
    </>
  );
}
