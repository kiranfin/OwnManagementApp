import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService, ServerView, ServiceExpect } from "../../types";
import { backendStatusLine, backendStatusText, checkResultLine, formatMs, formatPercent } from "../../utils/server";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Pencil, Trash2 } from "../ui/icons";
import { statusToneColors } from "../ui/StatusPill";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";
import { checkColor } from "./CheckStrip";
import { ServerTag } from "./ServerRows";

type BackendDetailSheetProps = {
  checking: boolean;
  onCheck: () => void;
  onClose: () => void;
  onEdit: () => void;
  onRemove: () => void;
  /** The switch "Regelmäßig prüfen": false pauses the backend. */
  onToggleEnabled: (enabled: boolean) => void;
  saving: boolean;
  /** The server the backend runs on, shown above the name. */
  server: ServerView | null;
  service: MonitoredService | null;
  visible: boolean;
};

const EXPECT_TEXT: Record<ServiceExpect, string> = { "200": "nur bei Status 200", "2xx": "bei jedem 2xx Status", json: "bei status: ok im JSON" };

/**
 * One backend: status first, then the numbers and the last checks, the health URL, the switch for regular checks and one
 * button "Jetzt prüfen" with its result line. Edit and remove are the two icons next to the name.
 */
export function BackendDetailSheet({ checking, onCheck, onClose, onEdit, onRemove, onToggleEnabled, saving, server, service, visible }: BackendDetailSheetProps) {
  const tokens = useTokens();
  if (!service) return null;

  const status = backendStatusLine(service);
  const dot = statusToneColors(status.tone, tokens).fill;
  const result = checkResultLine(service);
  const bars = service.recent;
  const maxLatency = Math.max(100, ...bars.map((check) => check.latencyMs ?? 0));

  const stats = [
    { label: "Uptime 24 h", value: service.uptime24h != null ? formatPercent(service.uptime24h, 1) : "Neu" },
    { label: "7 Tage", value: service.uptime7d != null ? formatPercent(service.uptime7d, 1) : "Neu" },
    { label: "Ø Antwort", value: service.avgLatency24h != null ? formatMs(service.avgLatency24h) : "k. A." }
  ];

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 32, paddingHorizontal: 20, paddingTop: 8 }}>
        <View className="flex-row items-center gap-2">
          <View className="min-w-0 flex-1 gap-1">
            {server ? (
              <View className="flex-row items-center gap-1.5">
                <ServerTag server={server} size={20} />
                <Text numberOfLines={1} tone="muted" variant="caption">{`auf ${server.name}`}</Text>
              </View>
            ) : null}
            <Text numberOfLines={1} variant="h3">
              {service.name}
            </Text>
          </View>
          <IconButton accessibilityLabel="Backend bearbeiten" disabled={saving} icon={Pencil} onPress={onEdit} tone="sunken" />
          <IconButton accessibilityLabel="Backend entfernen" disabled={saving} icon={Trash2} onPress={onRemove} tone="sunken" />
        </View>

        <View className="gap-1.5">
          <View className="flex-row items-center gap-2.5">
            <View className="size-3 rounded-full" style={{ backgroundColor: dot }} />
            <Text tone={status.tone === "neutral" ? "muted" : status.tone} variant="h2">
              {status.label}
            </Text>
          </View>
          <Text tone="muted" variant="bodyS">
            {backendStatusText(service)}
          </Text>
        </View>

        <View className="flex-row">
          {stats.map((stat, index) => (
            <View className={`flex-1 gap-0.5 ${index > 0 ? "border-l border-line pl-3.5" : ""}`} key={stat.label}>
              <Text tabular variant="h4">
                {stat.value}
              </Text>
              <Text tone="muted" variant="caption">
                {stat.label}
              </Text>
            </View>
          ))}
        </View>

        <View className="gap-2">
          <Text tone="muted" variant="caption">{`Antwortzeit der letzten ${bars.length} Prüfungen`}</Text>
          <View accessibilityLabel={`Antwortzeiten der letzten ${bars.length} Prüfungen`} accessible className="h-[84px] flex-row items-end gap-[3px] rounded-sm bg-paper p-2.5">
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
          <View className="min-h-[46px] flex-row items-center justify-between gap-3">
            <Text tone="muted" variant="bodyS">
              Health-URL
            </Text>
            <Text className="shrink text-right" numberOfLines={1} variant="labelS">
              {service.healthUrl}
            </Text>
          </View>
          <View className="min-h-[58px] flex-row items-center justify-between gap-3 border-t border-line">
            <View className="min-w-0 flex-1">
              <Text variant="labelS">Regelmäßig prüfen</Text>
              <Text tone="muted" variant="caption">{`Jede Minute, online ${EXPECT_TEXT[service.expect]}`}</Text>
            </View>
            <Switch accessibilityLabel="Regelmäßig prüfen" disabled={saving} onChange={onToggleEnabled} value={service.enabled} />
          </View>
        </View>

        <View className="gap-2">
          <Button loading={checking} onPress={onCheck}>
            Jetzt prüfen
          </Button>
          <Text className="text-center" tone={result.ok === null ? "muted" : result.ok ? "success" : "danger"} variant="bodyS">
            {result.text}
          </Text>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
