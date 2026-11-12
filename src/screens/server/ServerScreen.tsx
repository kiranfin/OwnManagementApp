import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { BackendDetailSheet } from "../../components/server/BackendDetailSheet";
import { BackendFormPrefill, BackendFormSheet } from "../../components/server/BackendFormSheet";
import { BackendList, DiscoveredList } from "../../components/server/BackendList";
import { MetricsChart } from "../../components/server/MetricsChart";
import { ServerInfoCard, ServerStatTiles } from "../../components/server/ServerOverviewCards";
import { Fab } from "../../components/ui/Fab";
import { RefreshCw } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import {
  useDiscoveredServices,
  useMonitoredServices,
  useServerActions,
  useServerOverview
} from "../../hooks/useServer";
import { useThemeColors } from "../../store/theme.store";
import { spacing, typography } from "../../theme/tokens";
import { DiscoveredService, MonitoredService, ServerOverview } from "../../types";
import { formatAgo } from "../../utils/server";

type FormState = { key: number; open: boolean; prefill: BackendFormPrefill | null; service: MonitoredService | null };

function summary(overview: ServerOverview | undefined, services: MonitoredService[]) {
  const parts: string[] = [];
  if (overview?.server) parts.push(overview.server.type.name, overview.server.location.city);
  else if (overview) parts.push(overview.system.hostname);

  const down = services.filter((service) => service.status === "offline").length;
  parts.push(down ? `${down} Backend${down === 1 ? "" : "s"} offline` : services.length ? "Alles online" : "Keine Backends");
  return parts.join(" · ");
}

export function ServerScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const overview = useServerOverview();
  const services = useMonitoredServices();
  const discovered = useDiscoveredServices();
  const actions = useServerActions();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({ key: 0, open: false, prefill: null, service: null });

  if (overview.isLoading || services.isLoading) return <StateView title="Server wird geladen" type="loading" />;
  if (overview.isError) {
    return <StateView message={overview.error.message} title="Server konnte nicht geladen werden" type="error" />;
  }

  const list = services.data ?? [];
  const found = discovered.data ?? [];
  const detail = list.find((service) => service.id === detailId) ?? null;
  const refreshing = overview.isFetching || services.isFetching;

  const openForm = (service: MonitoredService | null, prefill: BackendFormPrefill | null = null) => {
    actions.resetTest();
    setDetailId(null);
    setForm((current) => ({ key: current.key + 1, open: true, prefill, service }));
  };
  const closeForm = () => setForm((current) => ({ ...current, open: false }));

  const adopt = (item: DiscoveredService) =>
    openForm(null, { healthUrl: item.suggestedUrl, name: item.name, source: "discovered" });

  const confirmRemove = (service: MonitoredService) =>
    Alert.alert(`${service.name} entfernen?`, "Der Verlauf der Checks wird mit gelöscht.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => actions.remove(service.id, () => setDetailId(null)), style: "destructive", text: "Entfernen" }
    ]);

  return (
    <>
      <Screen scroll={false}>
        <View style={styles.root}>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <ScreenHeader
              actions={
                <IconButton
                  accessibilityLabel="Aktualisieren"
                  active={refreshing}
                  icon={RefreshCw}
                  onPress={() => void queryClient.invalidateQueries({ queryKey: ["server"] })}
                />
              }
              onBack={() => navigation?.goBack()}
              subtitle={summary(overview.data, list)}
              title="Server"
            />

            {overview.data ? (
              <>
                <ServerInfoCard overview={overview.data} />
                <ServerStatTiles overview={overview.data} />
                <MetricsChart hetznerConfigured={overview.data.hetznerConfigured} />
              </>
            ) : null}

            {services.isError ? (
              <StateView message={services.error.message} title="Backends konnten nicht geladen werden" />
            ) : (
              <BackendList onOpen={(service) => setDetailId(service.id)} services={list} />
            )}

            <DiscoveredList items={found} onAdopt={adopt} onDismiss={(item) => actions.dismiss(item.key)} />

            {overview.data ? (
              <Text style={[styles.footer, { color: colors.muted }]}>
                {`Aktualisiert ${formatAgo(overview.data.updatedAt)} · ${
                  overview.data.hetznerConfigured ? "Hetzner Cloud API und Prozess-Scan" : "Prozess-Scan"
                }`}
              </Text>
            ) : null}
          </ScrollView>

          <Fab label="Backend" onPress={() => openForm(null)} />
        </View>
      </Screen>

      <BackendDetailSheet
        checking={actions.checking}
        onCheck={() => detail && actions.check(detail.id)}
        onClose={() => setDetailId(null)}
        onEdit={() => detail && openForm(detail)}
        onRemove={() => detail && confirmRemove(detail)}
        onTogglePause={() => detail && actions.update(detail.id, { enabled: !detail.enabled })}
        saving={actions.saving}
        service={detail}
        visible={Boolean(detail)}
      />

      <BackendFormSheet
        discovered={found}
        key={form.key}
        onClose={closeForm}
        onSave={(input) => {
          if (form.service) {
            const { source: _source, ...update } = input;
            actions.update(form.service.id, update, closeForm);
            return;
          }
          actions.create(input, closeForm);
        }}
        onTest={actions.test}
        prefill={form.prefill}
        saving={actions.saving}
        service={form.service}
        testError={actions.testError}
        testResult={actions.testResult}
        testing={actions.testing}
        visible={form.open}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: 96
  },
  footer: {
    ...typography.meta,
    fontSize: 12,
    marginHorizontal: 4
  },
  root: {
    flex: 1
  }
});
