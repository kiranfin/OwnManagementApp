import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService } from "../../types";
import { kindMeta } from "../../utils/checkKinds";
import { formatPercent } from "../../utils/server";
import { serviceMeta, serviceStatus } from "../../utils/serviceText";
import { statusToneColors } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { CheckStrip } from "./CheckStrip";

const STRIP_LENGTH = 12;

const TILE_SIZE = 36;
const ICON_SIZE = 18;

/** One backend: icon tile of its kind with the status dot on the corner, name, short meta line, the last checks and the 24 h uptime. */
export function BackendRow({ first, onOpen, service }: { first: boolean; onOpen: (service: MonitoredService) => void; service: MonitoredService }) {
  const tokens = useTokens();
  const status = serviceStatus(service);
  const dot = statusToneColors(status.tone, tokens).fill;
  const Icon = kindMeta(service.kind).icon;
  const uptime = service.uptime24h != null ? formatPercent(service.uptime24h, service.uptime24h === 100 ? 0 : 1) : service.status === "unknown" ? "n/a" : "Neu";

  return (
    <Pressable
      accessibilityLabel={`${service.name}, ${status.label}`}
      accessibilityRole="button"
      className={`min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-70 ${first ? "" : "border-t border-line"}`}
      onPress={() => onOpen(service)}
    >
      <View className="items-center justify-center rounded-sm bg-surface-sunken" style={{ height: TILE_SIZE, width: TILE_SIZE }}>
        <Icon color={tokens.inkSoft} size={ICON_SIZE} />
        <View className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-surface" style={{ backgroundColor: dot }} />
      </View>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="h6">
          {service.name}
        </Text>
        <Text numberOfLines={1} tone={service.status === "offline" ? "danger" : "muted"} variant="bodyS">
          {serviceMeta(service)}
        </Text>
      </View>
      <View className="w-[58px] flex-row">
        <CheckStrip length={STRIP_LENGTH} service={service} />
      </View>
      <Text className="min-w-11 text-right" tabular tone="muted" variant="labelS">
        {uptime}
      </Text>
    </Pressable>
  );
}
