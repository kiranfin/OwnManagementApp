import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TransitActiveConnection } from "../../types";
import { leaveInfo } from "../../utils/leaveTime";
import { delayMinutes, departureCountdown, departureOf, formatStopName, getTransitLineColor } from "../../utils/transit";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { MapPin } from "../ui/icons";
import { LoadingLine } from "../ui/LoadingLine";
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
  /** True while the location or the departures are still loading: the empty text then comes with the loader. */
  loading: boolean;
  onPress: () => void;
  placeName: string | null;
  /** Minutes to walk to the stop of the place. With it every departure shows when to leave. */
  walkMinutes: number | null;
  /**
   * True when no birthday tile sits next to it. Then it spans the row and shows the first two departures side by
   * side. Next to a birthday it shows the first one big and the second one as a line below.
   */
  wide: boolean;
};

type Departure = ReturnType<typeof departureInfo>;

function departureInfo(connection: TransitActiveConnection, fallbackColor: string, walkMinutes: number | null) {
  const live = connection.live;
  return {
    color: getTransitLineColor(live?.productName, live?.lineName, fallbackColor),
    countdown: departureCountdown(live?.realtimeDeparture ?? live?.plannedDeparture ?? null),
    delay: delayMinutes(live?.plannedDeparture, live?.realtimeDeparture),
    direction: formatStopName(live?.direction ?? connection.destinationName),
    icon: connection.icon,
    leave: leaveInfo(departureOf(connection), walkMinutes),
    line: live?.lineName ?? connection.name,
    name: connection.name
  };
}

/** First row: the icon and the name the user gave the connection. One line, so the rows below start at the same height. */
function ConnectionName({ departure, small }: { departure: Departure; small?: boolean }) {
  const tokens = useTokens();

  return (
    <View className="flex-row items-center gap-2">
      <TransitIcon color={tokens.ink} icon={departure.icon} size={ICON_SIZE} />
      <Text className={`min-w-0 flex-1 ${todayWidgetText[TONE]}`} numberOfLines={1} variant={small ? "bodyS" : "labelS"}>
        {departure.name}
      </Text>
    </View>
  );
}

/**
 * Second row: the line badge and the direction of the line. The row always has the height of two text lines (2 x 18px
 * line height), so a one line and a two line direction put the minutes below at the same place.
 */
function LineAndDirection({ departure, small }: { departure: Departure; small?: boolean }) {
  return (
    <View className="h-9 flex-row items-center gap-2">
      <TransitLineBadge color={departure.color} line={departure.line} small />
      <Text className={`min-w-0 flex-1 ${todayWidgetText[TONE]}`} numberOfLines={2} variant={small ? "bodyS" : "labelS"}>
        {departure.direction}
      </Text>
    </View>
  );
}

/** Last row: minutes until departure and the delay, centered on the same line. */
function Minutes({ departure, small }: { departure: Departure; small?: boolean }) {
  return (
    <View className="flex-row items-center gap-2">
      <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant={small ? "labelS" : "h2"}>
        {small ? `in ${departure.countdown}` : departure.countdown}
      </Text>
      {departure.delay > 0 ? <Text tabular tone="warning" variant={small ? "labelS" : "h6"}>{`+${departure.delay}`}</Text> : null}
    </View>
  );
}

/** One departure in three rows: icon and connection name, line and direction, minutes with the delay. */
function DepartureBlock({ departure, small }: { departure: Departure; small?: boolean }) {
  return (
    <View className="min-w-0 flex-1 gap-1">
      <ConnectionName departure={departure} small={small} />
      <LineAndDirection departure={departure} small={small} />
      <Minutes departure={departure} small={small} />
      {departure.leave ? (
        <Text className={todayWidgetText[TONE]} numberOfLines={1} tabular variant={small ? "caption" : "labelS"}>
          {`Losgehen um ${departure.leave.clock}`}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Bus und Bahn on Heute. Next to a birthday a half tile: the next departure big, the one after it smaller below.
 * Without a birthday the full row: both departures side by side with a vertical divider.
 */
export function TodayTransitWidget({ departures, emptyText, loading, onPress, placeName, walkMinutes, wide }: TodayTransitWidgetProps) {
  const tokens = useTokens();
  const shown = departures.slice(0, 2).map((connection) => departureInfo(connection, tokens.inkMuted, walkMinutes));
  const [first, second] = shown;
  const label = first
    ? `Abfahrten: ${(wide ? shown : [first]).map((item) => `${item.line} nach ${item.direction} in ${item.countdown}`).join(", ")}`
    : `Bus und Bahn: ${emptyText}`;

  return (
    <TodayWidget accessibilityLabel={label} onPress={onPress} size={wide ? "full" : "half"} tone={TONE}>
      <TodayWidgetHeader icon={MapPin} title={placeName ?? "Bus und Bahn"} tone={TONE} />
      {!first ? (
        loading ? (
          <LoadingLine className={todayWidgetText[TONE]} label={emptyText} numberOfLines={2} variant="body" />
        ) : (
          <Text className={todayWidgetText[TONE]} numberOfLines={2} variant="body">
            {emptyText}
          </Text>
        )
      ) : wide ? (
        <View className="flex-row items-stretch gap-4">
          <DepartureBlock departure={first} />
          {second ? (
            <>
              <View className="w-px bg-tag-teal-text opacity-25" />
              <DepartureBlock departure={second} />
            </>
          ) : null}
        </View>
      ) : (
        <View className="gap-2">
          <DepartureBlock departure={first} />
          {second ? <DepartureBlock departure={second} small /> : null}
        </View>
      )}
    </TodayWidget>
  );
}
