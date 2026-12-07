import { Fragment } from "react";
import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TransitActiveConnection } from "../../types";
import { delayMinutes, departureCountdown, formatStopName, getTransitLineColor } from "../../utils/transit";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { MapPin } from "../ui/icons";
import { Text } from "../ui/Text";
import { TransitIcon } from "./TransitBits";
import { TransitLineBadge } from "./TransitLineBadge";

const TONE = "teal";
const ICON_SIZE = 18;

type TodayTransitWidgetProps = {
  /** Next departures of the active place, already sorted. */
  departures: TransitActiveConnection[];
  /** Shown when there are no departures: reading the location or nothing in range. */
  emptyText: string;
  onPress: () => void;
  placeName: string | null;
  /**
   * True when no birthday tile sits next to it. Then it spans the row and lists every departure it gets
   * (at least two when there are two). Next to a birthday it shows the next one only.
   */
  wide: boolean;
};

type Departure = ReturnType<typeof departureInfo>;

function departureInfo(connection: TransitActiveConnection, fallbackColor: string) {
  const live = connection.live;
  return {
    color: getTransitLineColor(live?.productName, live?.lineName, fallbackColor),
    countdown: departureCountdown(live?.realtimeDeparture ?? live?.plannedDeparture ?? null),
    delay: delayMinutes(live?.plannedDeparture, live?.realtimeDeparture),
    direction: formatStopName(live?.direction ?? connection.destinationName),
    icon: connection.icon,
    id: connection.id,
    line: live?.lineName ?? connection.name
  };
}

/** The half tile: one departure big, countdown on top, line and direction below. */
function SingleDeparture({ departure }: { departure: Departure }) {
  const tokens = useTokens();

  return (
    <View className="gap-1">
      <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant="h2">
        {departure.countdown}
      </Text>
      <View className="flex-row items-center gap-2">
        <TransitIcon color={tokens.ink} icon={departure.icon} size={ICON_SIZE} />
        <TransitLineBadge color={departure.color} line={departure.line} />
        <Text className={`min-w-0 shrink ${todayWidgetText[TONE]}`} numberOfLines={1} variant="labelS">
          {departure.direction}
        </Text>
      </View>
      {departure.delay > 0 ? <Text tabular tone="warning" variant="labelS">{`+${departure.delay} Min`}</Text> : null}
    </View>
  );
}

/** One departure in the wide list: line, direction, delay and the countdown on the right. */
function DepartureRow({ departure }: { departure: Departure }) {
  const tokens = useTokens();

  return (
    <View className="min-h-12 flex-row items-center gap-2.5">
      <TransitIcon color={tokens.ink} icon={departure.icon} size={ICON_SIZE} />
      <TransitLineBadge color={departure.color} line={departure.line} />
      <Text className="min-w-0 flex-1" numberOfLines={1} variant="body">
        {departure.direction}
      </Text>
      {departure.delay > 0 ? <Text tabular tone="warning" variant="labelS">{`+${departure.delay}`}</Text> : null}
      <Text tabular variant="h6">
        {departure.countdown}
      </Text>
    </View>
  );
}

/** Bus und Bahn on Heute. Next to a birthday a half tile with the next departure, otherwise the full row with a list. */
export function TodayTransitWidget({ departures, emptyText, onPress, placeName, wide }: TodayTransitWidgetProps) {
  const tokens = useTokens();
  const shown = departures.map((connection) => departureInfo(connection, tokens.inkMuted));
  const [first] = shown;
  const label = first
    ? `Abfahrten: ${(wide ? shown : [first]).map((item) => `${item.line} nach ${item.direction} in ${item.countdown}`).join(", ")}`
    : `Bus und Bahn: ${emptyText}`;

  return (
    <TodayWidget accessibilityLabel={label} onPress={onPress} size={wide ? "full" : "half"} tone={TONE}>
      <TodayWidgetHeader icon={MapPin} title={placeName ?? "Bus und Bahn"} tone={TONE} />
      {!first ? (
        <Text className={todayWidgetText[TONE]} numberOfLines={2} variant="body">
          {emptyText}
        </Text>
      ) : wide ? (
        <View className="rounded-md bg-surface px-3">
          {shown.map((departure, index) => (
            <Fragment key={departure.id}>
              {index > 0 ? <View className="h-px bg-line" /> : null}
              <DepartureRow departure={departure} />
            </Fragment>
          ))}
        </View>
      ) : (
        <SingleDeparture departure={first} />
      )}
    </TodayWidget>
  );
}
