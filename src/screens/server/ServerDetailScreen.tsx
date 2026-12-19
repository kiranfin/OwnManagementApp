import { useQueryClient } from "@tanstack/react-query";
import { Pressable, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { AgentCard, AgentNotice } from "../../components/server/AgentCards";
import { BackendRow } from "../../components/server/BackendRow";
import { DiscoveredList } from "../../components/server/DiscoveredList";
import { ServerChart } from "../../components/server/ServerChart";
import { ServerFactsCard } from "../../components/server/ServerFactsCard";
import { ServerFormSheet } from "../../components/server/ServerFormSheet";
import { ServerTag } from "../../components/server/ServerRows";
import { UsageMeters } from "../../components/server/UsageMeters";
import { IconButton } from "../../components/ui/IconButton";
import { ChevronLeft, Pencil, Plus } from "../../components/ui/icons";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useTokens } from "../../theme/useTokens";
import { useDiscoveredServices, useServerOverview } from "../../hooks/useServer";
import { serverStateLine } from "../../utils/server";
import { ServerSheets } from "./ServerSheets";
import { useServerFlows } from "./useServerFlows";

type ServerDetailScreenProps = {
  navigation: { goBack(): void };
  route: { params: { serverId: string } };
};

/** One server: agent state, usage and history, what the agent found, its backends, the facts and the agent itself. */
export function ServerDetailScreen({ navigation, route }: ServerDetailScreenProps) {
  const tokens = useTokens();
  const queryClient = useQueryClient();
  const overview = useServerOverview();
  const serverId = route.params.serverId;
  const flows = useServerFlows(serverId);
  const data = overview.data;
  const server = data?.servers.find((entry) => entry.id === serverId) ?? null;
  const found = useDiscoveredServices(serverId, server?.agent.state === "online");

  if (overview.isLoading) return <StateView title="Server wird geladen" type="loading" />;
  if (!data || !server) {
    return <StateView actionLabel="Zurück" message="Der Server ist nicht mehr da." onAction={navigation.goBack} title="Server nicht gefunden" type="error" />;
  }

  const { actions } = flows;
  const services = data.services.filter((service) => service.serverId === serverId);
  const reinstall = () => flows.openConnect(server);
  const stale = server.agent.state !== "online";

  return (
    <>
      <Screen onRefresh={() => queryClient.invalidateQueries({ queryKey: ["server"] })}>
        <View className="min-h-12 flex-row items-center gap-1 pt-1">
          <IconButton accessibilityLabel="Zurück" icon={ChevronLeft} onPress={navigation.goBack} tone="plain" />
          <ServerTag server={server} size={36} />
          <View className="min-w-0 flex-1 pl-1.5">
            <Text numberOfLines={1} variant="h3">
              {server.name}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <View className="size-2 rounded-full" style={{ backgroundColor: stale ? tokens.warning : tokens.success }} />
              <Text numberOfLines={1} tone="muted" variant="bodyS">
                {serverStateLine(server)}
              </Text>
            </View>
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
          <DiscoveredList busyKeys={actions.adopting} items={found.data ?? []} onAdopt={(item) => flows.adopt(item, serverId)} onDismiss={(item) => actions.dismiss(item.key, serverId)} />
        ) : null}

        <View className="gap-2.5">
          <SectionTitle>Backends</SectionTitle>
          <View className="overflow-hidden rounded-md border border-line bg-surface">
            {services.map((service, index) => (
              <BackendRow first={index === 0} key={service.id} onOpen={flows.openDetail} service={service} />
            ))}
            <Pressable
              accessibilityRole="button"
              className={`min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-70 ${services.length ? "border-t border-line" : ""}`}
              onPress={() => flows.openBackend(null, null)}
            >
              <Plus color={tokens.accentText} size={18} />
              <Text tone="accent" variant="labelS">
                Backend hinzufügen
              </Text>
            </Pressable>
          </View>
        </View>

        <ServerFactsCard server={server} />
        <AgentCard onReinstall={reinstall} server={server} />
      </Screen>

      {flows.serverForm.server ? (
        <ServerFormSheet
          key={`server-${flows.serverForm.key}`}
          onClose={flows.closeServer}
          onRemove={() => flows.serverForm.server && flows.confirmRemoveServer(flows.serverForm.server, navigation.goBack)}
          onSave={flows.saveServer}
          saving={actions.saving}
          server={flows.serverForm.server}
          visible={flows.serverForm.open}
        />
      ) : null}
      <ServerSheets flows={flows} overview={data} serverLocked />
    </>
  );
}
