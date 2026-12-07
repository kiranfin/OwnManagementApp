import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TransitActiveConnection, TransitOverviewPlace } from "../../types";
import { formatCountdown, formatDay, formatDelay, formatDistance, formatStopName, formatTime, departureOf } from "../../utils/transit";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Pencil } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { SectionTitle } from "../ui/Typography";
import { Text } from "../ui/Text";
import { leaveInfo } from "../../utils/leaveTime";
import { LegTimeline, TransitIcon } from "./TransitBits";

const sheetContent = { gap: 16, paddingBottom: 24, paddingHorizontal: 20 } as const;

type PlaceDetailSheetProps = {
  loading: boolean;
  onClose: () => void;
  onDelete: (place: TransitOverviewPlace) => void;
  onEdit: (place: TransitOverviewPlace) => void;
  place: TransitOverviewPlace | null;
};

/** A place with its radius, distance and the saved connections. */
export function PlaceDetailSheet({ loading, onClose, onDelete, onEdit, place }: PlaceDetailSheetProps) {
  const tokens = useTokens();

  if (!place) return null;

  return (
    <BottomSheet onClose={onClose} title={place.name} visible>
      <BottomSheetScrollView contentContainerStyle={sheetContent}>
        <ListGroup>
          <ListRow title="Radius" value={`${place.radiusKm} km`} />
          <ListRow title="Entfernung" value={formatDistance(place.distanceKm) ?? "unbekannt"} />
          <ListRow title="Weg zur Haltestelle" value={place.walkMinutes === null ? "nicht angegeben" : `${place.walkMinutes} Min`} />
          <ListRow title="Verbindungen" value={String(place.connections.length)} />
        </ListGroup>

        <SectionTitle>Verbindungen</SectionTitle>
        {place.connections.length ? (
          <ListGroup>
            {place.connections.map((connection) => (
              <View className="min-h-14 flex-row items-center gap-3 px-4 py-3" key={connection.id}>
                <TransitIcon color={tokens.accentText} icon={connection.icon} size={18} />
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} variant="body">
                    {connection.name}
                  </Text>
                  <Text numberOfLines={1} tone="muted" variant="bodyS">
                    {`${formatStopName(connection.originName)} nach ${formatStopName(connection.destinationName)}`}
                  </Text>
                </View>
              </View>
            ))}
          </ListGroup>
        ) : (
          <Text tone="muted" variant="bodyS">
            Noch keine Verbindungen hinterlegt.
          </Text>
        )}

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button block icon={Pencil} onPress={() => onEdit(place)} variant="secondary">
              Bearbeiten
            </Button>
          </View>
          <Button disabled={loading} onPress={() => onDelete(place)} variant="danger-soft">
            Löschen
          </Button>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

type ConnectionDetailSheetProps = {
  connection: TransitActiveConnection | null;
  loading: boolean;
  onClose: () => void;
  onDelete: (connection: TransitActiveConnection) => void;
  onEdit: (connection: TransitActiveConnection) => void;
  /** Minutes to walk to the stop of the connection's place, null when not set. */
  walkMinutes: number | null;
};

/** Live detail of a connection: countdown, delay, arrival and every leg of the journey. */
export function ConnectionDetailSheet({ connection, loading, onClose, onDelete, onEdit, walkMinutes }: ConnectionDetailSheetProps) {
  if (!connection) return null;

  const live = connection.live;
  const departure = departureOf(connection);
  const leave = leaveInfo(departure, walkMinutes);

  return (
    <BottomSheet onClose={onClose} title={connection.name} visible>
      <BottomSheetScrollView contentContainerStyle={sheetContent}>
        {live ? (
          <>
            <View className="gap-1 rounded-md bg-accent-soft p-4">
              <Text tone="accent" variant="caption">
                Nächste Verbindung
              </Text>
              <Text tone="accent" variant="h2">
                {formatCountdown(departure)}
              </Text>
              <Text tone="soft" variant="bodyS">
                {`${formatDay(departure)}, ${live.durationMinutes ?? "--"} Min, ${live.interchanges === 1 ? "1 Umstieg" : `${live.interchanges} Umstiege`}`}
              </Text>
            </View>

            <ListGroup>
              {leave ? <ListRow title="Losgehen" value={`${leave.clock}, ${leave.label}`} /> : null}
              <ListRow title="Geplant" value={formatTime(live.plannedDeparture)} />
              <ListRow title="Aktuell" value={formatTime(live.realtimeDeparture)} />
              <ListRow title="Verspätung" value={formatDelay(live.delayMinutes)} />
              <ListRow title="Ankunft" value={`${formatTime(live.realtimeArrival)}, ${formatDay(live.realtimeArrival)}`} />
              {live.direction ? <ListRow title="Richtung" value={formatStopName(live.direction)} /> : null}
            </ListGroup>

            <SectionTitle>Komplette Verbindung</SectionTitle>
            {live.legs.length ? (
              <LegTimeline legs={live.legs} />
            ) : (
              <Text tone="muted" variant="bodyS">
                Keine Teilstrecken gefunden.
              </Text>
            )}
          </>
        ) : (
          <Text tone="warning" variant="body">
            {connection.error ?? "Noch keine Live-Daten verfügbar."}
          </Text>
        )}

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button block icon={Pencil} onPress={() => onEdit(connection)} variant="secondary">
              Bearbeiten
            </Button>
          </View>
          <Button disabled={loading} onPress={() => onDelete(connection)} variant="danger-soft">
            Löschen
          </Button>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
