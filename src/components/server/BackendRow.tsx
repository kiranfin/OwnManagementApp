import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { MonitoredService } from "../../types";
import { formatPercent, serviceMeta, serviceStatus } from "../../utils/server";
import { statusToneColors } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { CheckStrip } from "./CheckStrip";

const STRIP_LENGTH = 12;

/** One backend: status dot, name, short meta line, the last checks and the 24 h uptime. */
export function BackendRow({ first, onOpen, service }: { first: boolean; onOpen: (service: MonitoredService) => void; service: MonitoredService }) {
  const tokens = useTokens();
  const status = serviceStatus(service);
  const dot = statusToneColors(status.tone, tokens).fill;
  const uptime = service.uptime24h != null ? formatPercent(service.uptime24h, service.uptime24h === 100 ? 0 : 1) : service.status === "unknown" ? "n/a" : "Neu";

  return (
    <Pressable
      accessibilityLabel={`${service.name}, ${status.label}`}
      accessibilityRole="button"
      className={`min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-70 ${first ? "" : "border-t border-line"}`}
      onPress={() => onOpen(service)}
    >
      <View className="size-[9px] rounded-full" style={{ backgroundColor: dot }} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="h6">
          {service.name}
        </Text>
        <Text numberOfLines={1} tone={service.status === "offline" ? "danger" : "muted"} variant="bodyS">
          {serviceMeta(service)}
        </Text>
      </View>
      <View className="w-[58px]">
        <CheckStrip length={STRIP_LENGTH} service={service} />
      </View>
      <Text className="w-11 text-right" tabular tone="muted" variant="labelS">
        {uptime}
      </Text>
    </Pressable>
  );
}
