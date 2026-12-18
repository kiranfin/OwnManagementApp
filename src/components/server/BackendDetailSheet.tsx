import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService, ServerView } from "../../types";
import { kindMeta } from "../../utils/checkKinds";
import { checkSchedule, detailRows, detailStats } from "../../utils/serviceDetails";
import { backendStatusLine, backendStatusText, checkResultLine } from "../../utils/serviceText";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Pencil, Trash2 } from "../ui/icons";
import { statusToneColors } from "../ui/StatusPill";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";
import { AgentOutdatedHint, DetailChart, DetailRows, DetailStats } from "./KindDetails";
import { ServerTag } from "./ServerRows";

type BackendDetailSheetProps = {
  checking: boolean;
  onCheck: () => void;
  onClose: () => void;
  onEdit: () => void;
  /** "Agent neu installieren" of the hint that shows while the agent is too old for the kind. */
  onReinstallAgent: () => void;
  onRemove: () => void;
  /** The switch "Regelmäßig prüfen": false pauses the backend. */
  onToggleEnabled: (enabled: boolean) => void;
  saving: boolean;
  /** The server the backend runs on, shown above the name. */
  server: ServerView | null;
  service: MonitoredService | null;
  visible: boolean;
};

/**
 * One backend: status first, then the numbers and the chart of its kind, the facts of the last check, the switch for regular checks and one
 * button "Jetzt prüfen" with its result line. Edit and remove are the two icons next to the name.
 */
export function BackendDetailSheet({ checking, onCheck, onClose, onEdit, onReinstallAgent, onRemove, onToggleEnabled, saving, server, service, visible }: BackendDetailSheetProps) {
  const tokens = useTokens();
  if (!service) return null;

  const status = backendStatusLine(service);
  const dot = statusToneColors(status.tone, tokens).fill;
  const result = checkResultLine(service);

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 32, paddingHorizontal: 20, paddingTop: 8 }}>
        <View className="flex-row items-center gap-2">
          <View className="min-w-0 flex-1 gap-1">
            {server ? (
              <View className="flex-row items-center gap-1.5">
                <ServerTag server={server} size={20} />
                <Text numberOfLines={1} tone="muted" variant="caption">{`${kindMeta(service.kind).noun} auf ${server.name}`}</Text>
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

        <DetailStats stats={detailStats(service)} />

        <DetailChart service={service} />

        {service.reason === "agent_outdated" ? <AgentOutdatedHint onReinstall={onReinstallAgent} /> : null}

        <View className="rounded-md bg-paper px-3.5">
          <DetailRows rows={detailRows(service)} />
          <View className="min-h-[58px] flex-row items-center justify-between gap-3">
            <View className="min-w-0 flex-1">
              <Text variant="labelS">Regelmäßig prüfen</Text>
              <Text tone="muted" variant="caption">
                {checkSchedule(service)}
              </Text>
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
