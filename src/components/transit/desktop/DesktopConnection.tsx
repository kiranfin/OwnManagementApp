import { View } from "react-native";
import { TransitActiveConnection } from "../../../types";
import { departureOf, formatCountdown, formatStopName, formatTime } from "../../../utils/transit";
import { Card } from "../../ui/Card";
import { Pencil, Trash2 } from "../../ui/icons";
import { IconButton } from "../../ui/IconButton";
import { Text } from "../../ui/Text";
import { LeaveTimeRow } from "../LeaveTimeRow";
import { LegTimeline } from "../TransitBits";

type DesktopConnectionProps = {
  connection: TransitActiveConnection;
  onDelete: (connection: TransitActiveConnection) => void;
  onEdit: (connection: TransitActiveConnection) => void;
  walkMinutes: number | null;
};

/** The picked journey: when to leave, every leg and the facts of the departure. */
export function DesktopConnection({ connection, onDelete, onEdit, walkMinutes }: DesktopConnectionProps) {
  const live = connection.live;
  const facts = live
    ? [
        ["Abfahrt", formatCountdown(departureOf(connection))],
        ["Geplant", formatTime(live.plannedDeparture)],
        ["Dauer", live.durationMinutes ? `${live.durationMinutes} Min` : "--"],
        ["Umstiege", String(live.interchanges ?? "--")],
        ...(live.direction ? [["Richtung", formatStopName(live.direction)]] : [])
      ]
    : [];

  return (
    <Card className="gap-4 p-5">
      <View className="flex-row items-center gap-2">
        <Text accessibilityRole="header" className="min-w-0 flex-1" variant="h3">
          {connection.name}
        </Text>
        <IconButton accessibilityLabel="Verbindung bearbeiten" icon={Pencil} onPress={() => onEdit(connection)} size={17} tone="plain" />
        <IconButton accessibilityLabel="Verbindung löschen" icon={Trash2} onPress={() => onDelete(connection)} size={17} tone="plain" />
      </View>
      {live ? (
        <>
          <LeaveTimeRow departure={departureOf(connection)} walkMinutes={walkMinutes} />
          {live.legs.length ? (
            <LegTimeline legs={live.legs} />
          ) : (
            <Text tone="muted" variant="bodyS">
              Keine Teilstrecken gefunden.
            </Text>
          )}
          <View className="flex-row flex-wrap gap-x-6 gap-y-2 border-t border-line pt-3">
            {facts.map(([label, value]) => (
              <View key={label}>
                <Text tone="muted" variant="caption">
                  {label}
                </Text>
                <Text tabular variant="labelS">
                  {value}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : (
        <Text tone="warning" variant="body">
          {connection.error ?? "Noch keine Live-Daten verfügbar."}
        </Text>
      )}
    </Card>
  );
}
