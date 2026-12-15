import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService, ServerView } from "../../types";
import { formatClock, formatMs, formatPercent, reasonText, serviceStatus, SOURCE_LABEL } from "../../utils/server";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { AlertCircle } from "../ui/icons";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { checkColor } from "./CheckStrip";
import { ServerTag } from "./ServerRows";

type BackendDetailSheetProps = {
  checking: boolean;
  onCheck: () => void;
  onClose: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onTogglePause: () => void;
  saving: boolean;
  /** The server the backend runs on, shown next to the name. */
  server: ServerView | null;
  service: MonitoredService | null;
  visible: boolean;
};

const EXPECT_LABEL = { "200": "Nur 200", "2xx": "Jeder 2xx Status", json: "status: ok im JSON" } as const;

function outageText(service: MonitoredService) {
  const reason = reasonText(service);
  if (!reason || !service.failingSince) return null;

  const since = formatClock(service.failingSince);
  if (service.reason === "process_missing") {
    return {
      body: `Auf diesem Port hört seit ${since} kein Prozess mehr.${service.lastOkAt ? ` Zuletzt online: ${formatClock(service.lastOkAt)}.` : ""}`,
      title: reason
    };
  }

  return {
    body: `Fehlschläge seit ${since}.${service.lastCheck?.error ? ` Letzter Fehler: ${service.lastCheck.error}.` : ""}`,
    title: reason
  };
}

export function BackendDetailSheet({
  checking,
  onCheck,
  onClose,
  onEdit,
  onRemove,
  onTogglePause,
  saving,
  server,
  service,
  visible
}: BackendDetailSheetProps) {
  const tokens = useTokens();
  if (!service) return null;

  const status = serviceStatus(service);
  const outage = outageText(service);
  const bars = service.recent;
  const maxLatency = Math.max(100, ...bars.map((check) => check.latencyMs ?? 0));

  const stats = [
    { label: "Uptime 24 h", value: service.uptime24h != null ? formatPercent(service.uptime24h, 1) : "Neu" },
    { label: "7 Tage", value: service.uptime7d != null ? formatPercent(service.uptime7d, 1) : "Neu" },
    { label: "Ø Antwort", value: service.avgLatency24h != null ? formatMs(service.avgLatency24h) : "k. A." }
  ];

  const info = [
    { label: "Health-URL", value: service.healthUrl },
    { label: "Gilt als online bei", value: EXPECT_LABEL[service.expect] },
    { label: "Quelle", value: SOURCE_LABEL[service.source] },
    { label: "Zuletzt geprüft", value: service.lastCheck ? formatClock(service.lastCheck.checkedAt) : "Noch nie" },
    { label: "Zuletzt online", value: service.lastOkAt ? formatClock(service.lastOkAt) : "Noch nie" }
  ];

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 32, paddingHorizontal: 20, paddingTop: 8 }}>
        <View className="gap-1">
          <View className="flex-row items-center gap-1.5">
            {server ? <ServerTag server={server} size={20} /> : null}
            <Text tone="muted" variant="caption">{`Backend, ${SOURCE_LABEL[service.source]}${server ? `, auf ${server.name}` : ""}`}</Text>
          </View>
          <View className="flex-row items-center gap-2.5">
            <Text className="shrink" numberOfLines={1} variant="h3">
              {service.name}
            </Text>
            <StatusPill label={status.label} tone={status.tone} />
          </View>
        </View>

        {outage ? (
          <View className="flex-row gap-3 rounded-md bg-danger-soft px-3.5 py-3">
            <AlertCircle color={tokens.dangerText} size={20} />
            <View className="flex-1 gap-0.5">
              <Text tone="danger" variant="h6">
                {outage.title}
              </Text>
              <Text tone="soft" variant="bodyS">
                {outage.body}
              </Text>
            </View>
          </View>
        ) : null}

        <View className="flex-row gap-2">
          {stats.map((stat) => (
            <View className="flex-1 gap-0.5 rounded-sm bg-surface-sunken px-3 py-2.5" key={stat.label}>
              <Text tone="muted" variant="caption">
                {stat.label}
              </Text>
              <Text tabular variant="h5">
                {stat.value}
              </Text>
            </View>
          ))}
        </View>

        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text tone="muted" variant="caption">{`Antwortzeit, ${bars.length} Checks`}</Text>
            <View className="flex-row items-center gap-1.5">
              <View className="size-2 rounded-[2px] bg-accent" />
              <Text tone="soft" variant="caption">
                OK
              </Text>
              <View className="ml-1.5 size-2 rounded-[2px] bg-danger" />
              <Text tone="soft" variant="caption">
                Ausfall
              </Text>
            </View>
          </View>
          <View accessibilityLabel={`Antwortzeiten der letzten ${bars.length} Checks`} accessible className="h-[84px] flex-row items-end gap-[3px] rounded-sm bg-paper p-2.5">
            {bars.map((check) => (
              <View
                className="flex-1 rounded-[2px]"
                key={check.checkedAt}
                style={{
                  backgroundColor: check.state === "fail" ? tokens.danger : check.state === "slow" ? checkColor("slow", tokens) : tokens.accent,
                  height: check.state === "fail" ? "100%" : `${Math.max(12, ((check.latencyMs ?? 0) / maxLatency) * 100)}%`,
                  opacity: check.state === "fail" ? 1 : 0.8
                }}
              />
            ))}
          </View>
        </View>

        <View className="rounded-md bg-paper px-3.5">
          {info.map((row, index) => (
            <View className={`min-h-[46px] flex-row items-center justify-between gap-3 ${index > 0 ? "border-t border-line" : ""}`} key={row.label}>
              <Text tone="muted" variant="bodyS">
                {row.label}
              </Text>
              <Text className="shrink text-right" numberOfLines={1} variant="labelS">
                {row.value}
              </Text>
            </View>
          ))}
        </View>

        <View className="gap-2">
          <Button loading={checking} onPress={onCheck}>
            Jetzt prüfen
          </Button>
          <View className="flex-row gap-2">
            <Button onPress={onEdit} style={{ flex: 1 }} variant="secondary">
              Bearbeiten
            </Button>
            <Button disabled={saving} onPress={onTogglePause} style={{ flex: 1 }} variant="secondary">
              {service.enabled ? "Pausieren" : "Fortsetzen"}
            </Button>
          </View>
          {service.source !== "self" ? (
            <Button disabled={saving} onPress={onRemove} variant="danger-soft">
              Entfernen
            </Button>
          ) : null}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
