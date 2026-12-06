import { Fragment } from "react";
import { View } from "react-native";
import { TransitActiveConnection } from "../../types";
import { useTokens } from "../../theme/useTokens";
import { delayMinutes, departureCountdown, formatStopName, getTransitLineColor } from "../../utils/transit";
import { Card } from "../ui/Card";
import { MapPin } from "../ui/icons";
import { Text } from "../ui/Text";
import { TransitLineBadge } from "./TransitLineBadge";

type TodayTransitCardProps = {
  /** Next departures of the active place, already sorted. */
  departures: TransitActiveConnection[];
  /** Shown when there are no departures: reading the location or nothing in range. */
  emptyText: string;
  onPress: () => void;
  placeName: string | null;
};

/** Heute widget: the next departures of the nearest saved place. */
export function TodayTransitCard({ departures, emptyText, onPress, placeName }: TodayTransitCardProps) {
  const tokens = useTokens();

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="h5">Abfahrten</Text>
        {placeName ? (
          <View className="h-6 flex-row items-center gap-1 rounded-full bg-surface-sunken px-2">
            <MapPin color={tokens.inkSoft} size={14} />
            <Text numberOfLines={1} tone="soft" variant="caption">
              {placeName}
            </Text>
          </View>
        ) : null}
      </View>

      {departures.length ? (
        departures.map((connection, index) => (
          <Fragment key={connection.id}>
            {index > 0 ? <View className="h-px bg-line" /> : null}
            <DepartureRow connection={connection} />
          </Fragment>
        ))
      ) : (
        <Text tone="muted" variant="body">
          {emptyText}
        </Text>
      )}
    </Card>
  );
}

function DepartureRow({ connection }: { connection: TransitActiveConnection }) {
  const tokens = useTokens();
  const live = connection.live;
  const line = live?.lineName ?? connection.name;
  const departure = live?.realtimeDeparture ?? live?.plannedDeparture ?? null;
  const delay = delayMinutes(live?.plannedDeparture, live?.realtimeDeparture);
  const direction = live?.direction ? formatStopName(live.direction) : formatStopName(connection.destinationName);

  return (
    <View className="flex-row items-center gap-3">
      <TransitLineBadge color={getTransitLineColor(live?.productName, live?.lineName, tokens.inkMuted)} line={line} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="body">
          {connection.name}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {direction}
        </Text>
      </View>
      <View className="items-end">
        <Text tabular variant="h6">
          {departureCountdown(departure)}
        </Text>
        <Text tone={delay > 0 ? "warning" : "muted"} variant="caption">
          {delay > 0 ? `+${delay} später` : "pünktlich"}
        </Text>
      </View>
    </View>
  );
}
