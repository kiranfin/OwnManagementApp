import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TransitLeg } from "../../types";
import { formatStopName, formatTime, getTransitLineColor, lineLabel } from "../../utils/transit";
import { Bus } from "../ui/icons";
import { Text } from "../ui/Text";
import { TransitLineBadge } from "./TransitLineBadge";

/** Line badge on the official line color, label from the line or the product name. */
export function LineBadge({ lineName, productName }: { lineName?: string | null; productName?: string | null }) {
  const tokens = useTokens();

  return <TransitLineBadge color={getTransitLineColor(productName, lineName, tokens.inkMuted)} line={lineLabel(lineName, productName)} />;
}

/** The emoji the user picked for a place or connection, the bus icon without one. */
export function TransitIcon({ color, icon, size = 20 }: { color: string; icon?: string | null; size?: number }) {
  if (icon?.trim()) return <Text style={{ color, fontSize: size, lineHeight: size + 4 }}>{icon.trim().slice(0, 2)}</Text>;

  return <Bus color={color} size={size} />;
}

type TimelineRow = { badge: TransitLeg | null; key: string; late: boolean; name: string; sub: string; time: string };

function timelineRows(legs: TransitLeg[]): TimelineRow[] {
  const rows = legs.map((leg, index) => ({
    badge: leg,
    key: `leg-${index}`,
    late: (leg.delayMinutes ?? 0) > 0,
    name: formatStopName(leg.originName),
    sub: [leg.platform, leg.direction ? `Richtung ${formatStopName(leg.direction)}` : ""].filter(Boolean).join(", "),
    time: formatTime(leg.realtimeDeparture ?? leg.plannedDeparture)
  }));
  const last = legs[legs.length - 1];

  return last
    ? [...rows, { badge: null, key: "end", late: (last.delayMinutes ?? 0) > 0, name: formatStopName(last.destinationName), sub: "", time: formatTime(last.realtimeArrival ?? last.plannedArrival) }]
    : rows;
}

/** Stops of a journey as a vertical line: badge of the line, stop with platform and direction, time. */
export function LegTimeline({ legs }: { legs: TransitLeg[] }) {
  const rows = timelineRows(legs);

  return (
    <View>
      {rows.map((row, index) => (
        <View className="flex-row gap-2.5" key={row.key}>
          <View className="w-11 items-center">{row.badge ? <LineBadge lineName={row.badge.lineName} productName={row.badge.productName} /> : null}</View>
          <View className="w-4 items-center">
            <View className="mt-[5px] size-3 rounded-full border-2 border-accent bg-surface" />
            {index < rows.length - 1 ? <View className="my-1 w-0.5 flex-1 bg-line-strong" /> : null}
          </View>
          <View className={`min-w-0 flex-1 ${index < rows.length - 1 ? "pb-4" : ""}`}>
            <Text numberOfLines={1} variant="body">
              {row.name}
            </Text>
            {row.sub ? (
              <Text numberOfLines={1} tone="muted" variant="bodyS">
                {row.sub}
              </Text>
            ) : null}
          </View>
          <Text tabular tone={row.late ? "warning" : "ink"} variant="labelS">
            {row.time}
          </Text>
        </View>
      ))}
    </View>
  );
}
