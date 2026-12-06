import { Pressable, View } from "react-native";
import { TransitActiveConnection } from "../../types";
import { departureOf, formatStopName, formatTime, minutesUntil, shortCountdown } from "../../utils/transit";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { LineBadge } from "./TransitBits";

/** A departure that leaves within this many minutes is shown in the danger color. */
const URGENT_MINUTES = 4;

function DepartureRow({ connection, onPress }: { connection: TransitActiveConnection; onPress: () => void }) {
  const live = connection.live;
  const departure = departureOf(connection);
  const delay = live?.delayMinutes ?? null;
  const urgent = (minutesUntil(departure) ?? Number.POSITIVE_INFINITY) <= URGENT_MINUTES;
  const first = live?.legs[0];
  const detail = !live ? (connection.error ? "keine Live-Daten" : "") : delay === null ? "" : delay === 0 ? "pünktlich" : delay > 0 ? `+${delay} Min` : `${delay} Min`;

  return (
    <Pressable accessibilityRole="button" className="min-h-14 flex-row items-center gap-3 px-4 py-3 active:opacity-70" onPress={onPress}>
      <View className="w-10 items-center">
        <LineBadge lineName={first?.lineName ?? live?.lineName} productName={first?.productName ?? live?.productName} />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={1} variant="body">
          {connection.name}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {`${formatStopName(connection.originName)} nach ${formatStopName(connection.destinationName)}`}
        </Text>
      </View>
      <View className="items-end">
        <Text tabular tone={urgent ? "danger" : "accent"} variant="h6">
          {shortCountdown(departure)}
        </Text>
        <Text numberOfLines={1} tabular tone={delay !== null && delay > 0 ? "warning" : "muted"} variant="caption">
          {[departure ? formatTime(live?.plannedDeparture ?? departure) : "", detail].filter(Boolean).join(", ")}
        </Text>
      </View>
    </Pressable>
  );
}

/** "Weitere Abfahrten": the other connections of the place, nearest departure first. */
export function DepartureList({ connections, onOpen }: { connections: TransitActiveConnection[]; onOpen: (connection: TransitActiveConnection) => void }) {
  return (
    <ListGroup>
      {connections.map((connection) => (
        <DepartureRow connection={connection} key={connection.id} onPress={() => onOpen(connection)} />
      ))}
    </ListGroup>
  );
}
