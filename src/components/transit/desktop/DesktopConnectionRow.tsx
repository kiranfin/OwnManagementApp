import { Pressable, View } from "react-native";
import { useTokens } from "../../../theme/useTokens";
import { TransitActiveConnection } from "../../../types";
import { departureOf, formatCountdown, formatTime } from "../../../utils/transit";
import { ChevronRight } from "../../ui/icons";
import { StatusPill } from "../../ui/StatusPill";
import { Text } from "../../ui/Text";
import { TransitIcon } from "../TransitBits";

/** One connection in the list: name, delay, departure and arrival and how long until it leaves. */
export function DesktopConnectionRow({ connection, onPress, selected }: { connection: TransitActiveConnection; onPress: () => void; selected: boolean }) {
  const tokens = useTokens();
  const live = connection.live;
  const delay = live?.delayMinutes ?? null;
  const late = delay !== null && delay > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`w-full gap-3 rounded-md border-2 bg-surface p-4 active:opacity-70 ${selected ? "border-accent" : "border-line"}`}
      onPress={onPress}
    >
      <View className="flex-row items-center gap-2.5">
        <TransitIcon color={tokens.accentText} icon={connection.icon} size={22} />
        <Text className="min-w-0 flex-1" numberOfLines={1} variant="h5">
          {connection.name}
        </Text>
        {delay === null ? null : <StatusPill label={late ? `+${delay} Min` : "pünktlich"} tone={late ? "warning" : "success"} />}
      </View>
      {live ? (
        <View className="flex-row items-end gap-4">
          <View>
            <Text tone="muted" variant="caption">
              Ab
            </Text>
            <Text tabular tone={late ? "warning" : "ink"} variant="h4">
              {formatTime(live.realtimeDeparture ?? live.plannedDeparture)}
            </Text>
          </View>
          <ChevronRight color={tokens.inkMuted} size={18} />
          <View>
            <Text tone="muted" variant="caption">
              An
            </Text>
            <Text tabular variant="h4">
              {formatTime(live.realtimeArrival ?? live.plannedArrival)}
            </Text>
          </View>
          <View className="flex-1 items-end">
            <Text tone="muted" variant="caption">
              Abfahrt
            </Text>
            <Text tabular variant="h6">
              {formatCountdown(departureOf(connection))}
            </Text>
          </View>
        </View>
      ) : (
        <Text tone="warning" variant="bodyS">
          {connection.error ?? "Noch keine Live-Daten verfügbar."}
        </Text>
      )}
    </Pressable>
  );
}
