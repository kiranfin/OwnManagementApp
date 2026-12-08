import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TransitActiveConnection } from "../../types";
import { formatTime } from "../../utils/transit";
import { Card } from "../ui/Card";
import { ChevronRight } from "../ui/icons";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { LeaveTimeRow } from "./LeaveTimeRow";
import { LegTimeline, TransitIcon } from "./TransitBits";

type ConnectionCardProps = {
  connection: TransitActiveConnection;
  /** Small accent label above the name, for example "Nächste Verbindung". */
  label?: string;
  onPress: () => void;
  /** Minutes to walk to the stop, shown as "Losgehen um ..." when set. */
  walkMinutes: number | null;
};

/** One connection of the selected place, fully expanded: times, delay and the stops of the journey. */
export function ConnectionCard({ connection, label, onPress, walkMinutes }: ConnectionCardProps) {
  const tokens = useTokens();
  const live = connection.live;
  const delay = live?.delayMinutes ?? null;
  const late = delay !== null && delay > 0;

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-start justify-between gap-2">
        <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
          <TransitIcon color={tokens.accentText} icon={connection.icon} size={24} />
          <View className="min-w-0 flex-1">
            {label ? (
              <Text tone="accent" variant="caption">
                {label}
              </Text>
            ) : null}
            <Text numberOfLines={1} variant="h5">
              {connection.name}
            </Text>
          </View>
        </View>
        {delay === null ? null : <StatusPill label={late ? `+${delay} Min` : "pünktlich"} tone={late ? "warning" : "success"} />}
      </View>

      {live ? (
        <>
          <View className="flex-row items-center gap-4">
            <View>
              <Text tone="muted" variant="caption">
                {late ? `Ab, statt ${formatTime(live.plannedDeparture)}` : "Ab"}
              </Text>
              <Text tabular tone={late ? "warning" : "ink"} variant="h3">
                {formatTime(live.realtimeDeparture ?? live.plannedDeparture)}
              </Text>
            </View>
            <ChevronRight color={tokens.inkMuted} size={20} />
            <View>
              <Text tone="muted" variant="caption">
                An
              </Text>
              <Text tabular variant="h3">
                {formatTime(live.realtimeArrival ?? live.plannedArrival)}
              </Text>
            </View>
            <View className="flex-1 items-end">
              <Text tone="muted" variant="caption">
                Dauer
              </Text>
              <Text tabular variant="h6">
                {live.durationMinutes ? `${live.durationMinutes} Min` : "--"}
              </Text>
            </View>
          </View>
          <LeaveTimeRow departure={live.realtimeDeparture ?? live.plannedDeparture} walkMinutes={walkMinutes} />
          {live.legs.length ? <LegTimeline legs={live.legs} /> : null}
        </>
      ) : (
        <Text tone="warning" variant="bodyS">
          {connection.error ?? "Noch keine Live-Daten verfügbar."}
        </Text>
      )}
    </Card>
  );
}
