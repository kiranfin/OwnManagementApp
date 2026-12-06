import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Bus, ChevronRight, LocateFixed, MapPin, MoreHorizontal, Pencil, Plus, RefreshCw, Search, Trash2, X } from "../../components/ui/icons";
import { CreateTransitConnectionInput, transitApi } from "../../api/transit.api";
import { Screen } from "../../components/layout/Screen";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { IconButton } from "../../components/ui/IconButton";
import { Fab } from "../../components/ui/Fab";
import { BottomSheet, BottomSheetScrollView } from "../../components/ui/BottomSheet";
import { StateView } from "../../components/ui/StateView";
import { StatusPill, statusToneColors } from "../../components/ui/StatusPill";
import { SectionTitle } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { AppColors } from "../../theme/colors";
import { radius, spacing, typography, overlay } from "../../theme/tokens";
import { TransitActiveConnection, TransitLeg, TransitOverviewPlace, TransitStop } from "../../types";
import { getTransitLineColor, transportKindColors } from "../../utils/transit";
import { fonts } from "../../theme/fonts";

type Coordinates = {
  latitude: number;
  longitude: number;
};

type PlaceForm = {
  centerQuery: string;
  centerStop: TransitStop | null;
  icon: string;
  name: string;
  radiusKm: string;
};

type ConnectionForm = {
  destinationQuery: string;
  destinationStop: TransitStop | null;
  icon: string;
  name: string;
  originQuery: string;
  originStop: TransitStop | null;
};

type TransportKind = "BUS" | "SBAHN" | "UBAHN" | "OTHER";

const initialPlaceForm: PlaceForm = {
  centerQuery: "",
  centerStop: null,
  icon: "🎓",
  name: "",
  radiusKm: "1.5"
};

const initialConnectionForm: ConnectionForm = {
  destinationQuery: "",
  destinationStop: null,
  icon: "🚆",
  name: "",
  originQuery: "",
  originStop: null
};

function formatTime(value: string | null | undefined) {
  if (!value) return "--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

function formatDay(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  if (date.toDateString() === today.toDateString()) return "heute";
  if (date.toDateString() === tomorrow.toDateString()) return "morgen";
  return date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}

function minutesUntil(value: string | null | undefined) {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return null;
  return Math.max(0, Math.round((timestamp - Date.now()) / 60_000));
}

function formatCountdown(value: string | null | undefined) {
  const minutes = minutesUntil(value);
  if (minutes === null) return "--";
  if (minutes < 1) return "jetzt";
  if (minutes < 60) return `in ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) return rest ? `in ${hours} h ${rest} min` : `in ${hours} h`;

  const days = Math.floor(hours / 24);
  const dayHours = hours % 24;
  return dayHours ? `in ${days} d ${dayHours} h` : `in ${days} d`;
}

function formatDelay(delay: number | null) {
  if (delay === null) return "Live unbekannt";
  if (delay === 0) return "pünktlich";
  if (delay > 0) return `+${delay} min`;
  return `${delay} min`;
}

function formatDistance(distanceKm: number | null | undefined) {
  if (typeof distanceKm !== "number") return null;
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)} m`;
  return `${distanceKm.toFixed(1)} km`;
}

function formatStopName(value: string | null | undefined) {
  if (!value) return "-";

  return value
    .replace(/^[^,]+,\s*/, "")
    .replace(/\s+\([^)]*\)$/, "")
    .trim();
}

function transportKind(productName?: string | null, lineName?: string | null): TransportKind {
  const product = productName?.toLowerCase() ?? "";
  const line = lineName?.trim().toUpperCase() ?? "";

  if (product.includes("s-bahn") || line.startsWith("S")) return "SBAHN";
  if (product.includes("u-bahn") || line.startsWith("U")) return "UBAHN";
  if (product.includes("bus") || /^\d/.test(line)) return "BUS";
  return "OTHER";
}

function transportStyle(kind: TransportKind, colors: AppColors) {
  if (kind === "BUS") return { backgroundColor: transportKindColors.BUS, borderRadius: 7 };
  if (kind === "UBAHN") return { backgroundColor: transportKindColors.UBAHN, borderRadius: 7 };
  if (kind === "SBAHN") return { backgroundColor: transportKindColors.SBAHN, borderRadius: 999 };
  return { backgroundColor: colors.muted, borderRadius: 7 };
}

function LineBadge({ lineName, productName, size = "regular" }: { lineName?: string | null; productName?: string | null; size?: "small" | "regular" }) {
  const colors = useThemeColors();
  const label = lineName?.replace(/^S-Bahn\s+/i, "").trim() || productName || "?";

  return (
    <View
      style={[
        styles.lineBadge,
        size === "small" && styles.lineBadgeSmall,
        transportStyle(transportKind(productName, lineName), colors),
        { backgroundColor: getTransitLineColor(productName, lineName, colors.muted) }
      ]}
    >
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.lineBadgeText, size === "small" && styles.lineBadgeTextSmall]}>
        {label}
      </Text>
    </View>
  );
}

function TransitIcon({ color, icon, size = 20 }: { color: string; icon?: string | null; size?: number }) {
  if (icon?.trim()) {
    return <Text style={[styles.customIcon, { color, fontSize: size }]}>{icon.trim().slice(0, 2)}</Text>;
  }

  return <Bus color={color} size={size} />;
}

function stopFromConnection(id: string, name: string): TransitStop {
  return {
    id,
    latitude: null,
    longitude: null,
    matchQuality: null,
    name,
    parentName: null,
    shortName: name,
    stopId: null
  };
}

function formFromConnection(connection: TransitActiveConnection): ConnectionForm {
  return {
    destinationQuery: connection.destinationName,
    destinationStop: stopFromConnection(connection.destinationId, connection.destinationName),
    icon: connection.icon ?? initialConnectionForm.icon,
    name: connection.name,
    originQuery: connection.originName,
    originStop: stopFromConnection(connection.originId, connection.originName)
  };
}

function formFromPlace(place: TransitOverviewPlace): PlaceForm {
  return {
    centerQuery: "",
    centerStop: null,
    icon: place.icon ?? initialPlaceForm.icon,
    name: place.name,
    radiusKm: String(place.radiusKm)
  };
}

function inputFromConnectionForm(form: ConnectionForm): CreateTransitConnectionInput {
  if (!form.originStop || !form.destinationStop) {
    throw new Error("Bitte Start und Ziel auswählen.");
  }

  return {
    destinationId: form.destinationStop.id,
    destinationName: form.destinationStop.name,
    icon: form.icon.trim() || undefined,
    name: form.name.trim(),
    originId: form.originStop.id,
    originName: form.originStop.name
  };
}

function StopResult({ onSelect, stop }: { onSelect: (stop: TransitStop) => void; stop: TransitStop }) {
  const colors = useThemeColors();

  return (
    <Pressable onPress={() => onSelect(stop)} style={({ pressed }) => [styles.stopResult, pressed && styles.pressed]}>
      <View style={styles.stopText}>
        <Text style={[styles.stopTitle, { color: colors.text }]}>{stop.shortName}</Text>
        <Text numberOfLines={1} style={[styles.stopSubtitle, { color: colors.muted }]}>
          {stop.name}
        </Text>
      </View>
      <Text style={[styles.stopMeta, { color: colors.muted }]}>{stop.stopId ?? "VVS"}</Text>
    </Pressable>
  );
}

function departureOf(connection: TransitActiveConnection) {
  return connection.live?.realtimeDeparture ?? connection.live?.plannedDeparture ?? null;
}

function departureTimestamp(connection: TransitActiveConnection) {
  const value = departureOf(connection);
  const timestamp = value ? new Date(value).getTime() : Number.POSITIVE_INFINITY;
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

function shortCountdown(value: string | null | undefined) {
  const minutes = minutesUntil(value);
  if (minutes === null) return "--";
  if (minutes < 1) return "jetzt";
  if (minutes < 60) return `${minutes} min`;
  return formatTime(value);
}

function nextDeparture(place: TransitOverviewPlace) {
  return [...place.connections].sort((left, right) => departureTimestamp(left) - departureTimestamp(right))[0] ?? null;
}

function connectionLabel(count: number) {
  return count === 1 ? "1 Verbindung" : `${count} Verbindungen`;
}

function ConnectionRow({ connection, first, onPress }: { connection: TransitActiveConnection; first: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  const live = connection.live;
  const departure = departureOf(connection);
  const delay = live?.delayMinutes ?? null;
  const urgent = (minutesUntil(departure) ?? 99) <= 4;
  const delayText = !live ? (connection.error ? "keine Live-Daten" : "") : delay === null ? "" : delay === 0 ? "pünktlich" : delay > 0 ? `+${delay}` : `${delay}`;
  const delayColor = delay !== null && delay > 0 ? colors.warningText : delay === 0 ? colors.successText : colors.muted;
  const legs = live?.legs.length ? live.legs.slice(0, 3) : null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [tui.connection, !first && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }, pressed && tui.pressed]}
    >
      <View style={tui.connectionText}>
        <View style={tui.badges}>
          {legs ? (
            legs.map((leg, index) => (
              <View key={`${connection.id}-${index}`} style={tui.badgeStep}>
                {index > 0 ? <ChevronRight color={colors.muted} size={12} /> : null}
                <LineBadge lineName={leg.lineName} productName={leg.productName} size="small" />
              </View>
            ))
          ) : (
            <LineBadge lineName={live?.lineName} productName={live?.productName} size="small" />
          )}
        </View>
        <Text numberOfLines={1} style={[tui.connectionName, { color: colors.text }]}>
          {connection.name}
        </Text>
        <Text numberOfLines={1} style={[tui.connectionRoute, { color: colors.muted }]}>
          {formatStopName(connection.originName)} → {formatStopName(connection.destinationName)}
        </Text>
      </View>
      <View style={tui.connectionTime}>
        <Text numberOfLines={1} style={[tui.countdown, { color: urgent ? colors.danger : colors.accentText }]}>
          {shortCountdown(departure)}
        </Text>
        <Text numberOfLines={1} style={[tui.clock, { color: colors.muted }]}>
          {departure ? formatTime(live?.plannedDeparture ?? departure) : ""}
          {delayText ? <Text style={{ color: delayColor }}>{`${departure ? " " : ""}${delayText}`}</Text> : null}
        </Text>
      </View>
    </Pressable>
  );
}

function PlaceCard({
  active,
  onAddConnection,
  onHeaderPress,
  onOpenConnection,
  onOpenPlace,
  place
}: {
  active: boolean;
  onAddConnection: () => void;
  onHeaderPress: () => void;
  onOpenConnection: (connection: TransitActiveConnection) => void;
  onOpenPlace: () => void;
  place: TransitOverviewPlace;
}) {
  const colors = useThemeColors();
  const distance = formatDistance(place.distanceKm);
  const meta = [connectionLabel(place.connections.length), active ? `Radius ${place.radiusKm} km` : distance].filter(Boolean).join(" · ");

  return (
    <View style={[tui.card, { backgroundColor: colors.card, borderColor: active ? colors.primary : colors.border }, active && tui.cardActive]}>
      <Pressable accessibilityRole="button" onPress={onHeaderPress} style={({ pressed }) => [tui.cardHeader, pressed && tui.pressed]}>
        <View style={[tui.placeIcon, { backgroundColor: active ? colors.accentSoft : colors.input }]}>
          <TransitIcon color={active ? colors.accentText : colors.textSoft} icon={place.icon} />
        </View>
        <View style={tui.placeText}>
          <Text numberOfLines={1} style={[tui.placeName, { color: colors.text }]}>
            {place.name}
          </Text>
          <Text numberOfLines={1} style={[tui.placeMeta, { color: colors.muted }]}>
            {meta}
          </Text>
        </View>
        <Pressable
          accessibilityLabel="Ort bearbeiten"
          accessibilityRole="button"
          hitSlop={6}
          onPress={(event) => {
            event.stopPropagation();
            onOpenPlace();
          }}
          style={[tui.moreButton, { backgroundColor: colors.input }]}
        >
          <MoreHorizontal color={colors.textSoft} size={18} />
        </Pressable>
      </Pressable>

      {place.connections.length ? (
        <View style={[tui.connections, { borderTopColor: colors.border }]}>
          {place.connections.map((connection, index) => (
            <ConnectionRow key={connection.id} connection={connection} first={index === 0} onPress={() => onOpenConnection(connection)} />
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={onAddConnection}
        style={({ pressed }) => [tui.addConnection, { borderTopColor: colors.border }, pressed && tui.pressed]}
      >
        <Plus color={colors.accentText} size={16} />
        <Text style={[tui.addConnectionText, { color: colors.accentText }]}>Verbindung hinzufügen</Text>
      </Pressable>
    </View>
  );
}

function PlaceRow({ first, onPress, place }: { first: boolean; onPress: () => void; place: TransitOverviewPlace }) {
  const colors = useThemeColors();
  const next = nextDeparture(place);
  const nextLine = next?.live?.lineName?.replace(/^S-Bahn\s+/i, "").trim();
  const nextDepartureTime = next ? departureOf(next) : null;
  const meta = [connectionLabel(place.connections.length), formatDistance(place.distanceKm)].filter(Boolean).join(" · ");

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [tui.placeRow, !first && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }, pressed && tui.pressed]}
    >
      <View style={[tui.placeRowIcon, { backgroundColor: colors.input }]}>
        <TransitIcon color={colors.textSoft} icon={place.icon} size={18} />
      </View>
      <View style={tui.placeText}>
        <Text numberOfLines={1} style={[tui.placeRowName, { color: colors.text }]}>
          {place.name}
        </Text>
        <Text numberOfLines={1} style={[tui.placeMeta, { color: colors.muted }]}>
          {meta}
        </Text>
      </View>
      {nextLine && nextDepartureTime ? <StatusPill label={`${nextLine} ${formatCountdown(nextDepartureTime)}`} /> : null}
      <ChevronRight color={colors.muted} size={18} />
    </Pressable>
  );
}

function LocationBanner({
  activePlace,
  hasCoords,
  locationResolved,
  updatedAt
}: {
  activePlace: TransitOverviewPlace | null;
  hasCoords: boolean;
  locationResolved: boolean;
  updatedAt: number;
}) {
  const colors = useThemeColors();
  const distance = activePlace ? formatDistance(activePlace.distanceKm) : null;
  const tone = activePlace ? statusToneColors("success", colors) : statusToneColors("neutral", colors);
  const label = activePlace
    ? `Du bist bei ${activePlace.name}${distance ? ` · ${distance}` : ""}`
    : !locationResolved
      ? "Standort wird gelesen"
      : hasCoords
        ? "Kein gespeicherter Ort in der Nähe"
        : "Standort nicht verfügbar";
  const textColor = activePlace ? tone.text : colors.textSoft;

  return (
    <View style={[tui.banner, { backgroundColor: tone.background }]}>
      <View style={[tui.bannerDot, { backgroundColor: activePlace ? colors.success : colors.muted }]} />
      <Text numberOfLines={1} style={[tui.bannerText, { color: textColor }]}>
        {label}
      </Text>
      {updatedAt ? <Text style={[tui.bannerMeta, { color: textColor }]}>{`Live · ${formatTime(new Date(updatedAt).toISOString())}`}</Text> : null}
    </View>
  );
}

function PlaceSheet({
  coords,
  form,
  hintText,
  loading,
  onChange,
  onClose,
  onSubmit,
  placeResults,
  submitLabel,
  title,
  visible
}: {
  coords: Coordinates | null;
  form: PlaceForm;
  hintText?: string;
  loading: boolean;
  onChange: (form: PlaceForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  placeResults: TransitStop[];
  submitLabel: string;
  title: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const canSubmit = form.name.trim().length > 0 && Number(form.radiusKm) > 0;

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <View style={styles.sheetHeader}>
          <View>
            <Text style={[styles.sheetKicker, { color: colors.muted }]}>Standortbereich</Text>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text>
          </View>
          <Pressable onPress={onClose} style={[styles.iconButton, { backgroundColor: colors.input }]}>
            <X color={colors.muted} size={15} />
          </Pressable>
        </View>

        <InputGroup label="Name">
          <View style={styles.nameRow}>
            <TextInput maxLength={2} onChangeText={(icon) => onChange({ ...form, icon })} style={[styles.iconInput, { backgroundColor: colors.input, color: colors.text }]} value={form.icon} />
            <TextInput
              autoFocus
              onChangeText={(name) => onChange({ ...form, name })}
              placeholder="z.B. Universität Stuttgart"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.nameInput, { backgroundColor: colors.input, color: colors.text }]}
              value={form.name}
            />
          </View>
        </InputGroup>

        <InputGroup label="Radius in km">
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={(radiusKm) => onChange({ ...form, radiusKm: radiusKm.replace(",", ".") })}
            placeholder="1.5"
            placeholderTextColor={colors.muted}
            style={[styles.textInput, { backgroundColor: colors.input, color: colors.text }]}
            value={form.radiusKm}
          />
        </InputGroup>

        <InputGroup label="Mittelpunkt">
          <View style={[styles.searchBox, { backgroundColor: colors.input }]}>
            <Search color={colors.muted} size={17} />
            <TextInput
              onChangeText={(centerQuery) => onChange({ ...form, centerQuery, centerStop: null })}
              placeholder="Haltestelle suchen"
              placeholderTextColor={colors.muted}
              style={[styles.searchInput, { color: colors.text }]}
              value={form.centerStop?.name ?? form.centerQuery}
            />
          </View>
          {form.centerStop ? <Text style={[styles.selectedStop, { color: colors.primary }]}>{form.centerStop.name}</Text> : null}
          {!form.centerStop &&
            placeResults.map((stop) => (
              <StopResult
                key={stop.id}
                onSelect={(centerStop) =>
                  onChange({
                    ...form,
                    centerQuery: centerStop.name,
                    centerStop,
                    name: form.name.trim().length ? form.name : centerStop.shortName
                  })
                }
                stop={stop}
              />
            ))}
        </InputGroup>

        <View style={[styles.locationHint, { backgroundColor: colors.input }]}>
          <LocateFixed color={colors.primary} size={18} />
          <Text style={[styles.locationHintText, { color: colors.muted }]}>
            {hintText ?? (form.centerStop ? "Die ausgewählte Haltestelle wird als Mittelpunkt gespeichert." : coords ? "Ohne Haltestelle wird dein aktueller Standort gespeichert." : "Ohne Haltestelle wird beim Speichern dein Standort abgefragt.")}
          </Text>
        </View>

        <Pressable disabled={!canSubmit || loading} onPress={onSubmit} style={({ pressed }) => [styles.submitButton, { backgroundColor: colors.primary, opacity: !canSubmit || loading ? 0.45 : pressed ? 0.78 : 1 }]}>
          {loading ? <ActivityIndicator color={colors.onAccent} size="small" /> : <Plus color={colors.onAccent} size={18} />}
          <Text style={styles.submitText}>{loading ? "Wird gespeichert" : submitLabel}</Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function ConnectionSheet({
  destinationResults,
  form,
  loading,
  onChange,
  onClose,
  onSubmit,
  originResults,
  submitLabel,
  title,
  visible
}: {
  destinationResults: TransitStop[];
  form: ConnectionForm;
  loading: boolean;
  onChange: (form: ConnectionForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  originResults: TransitStop[];
  submitLabel: string;
  title: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const canSubmit = form.name.trim().length > 0 && form.originStop && form.destinationStop;

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <View style={styles.sheetHeader}>
          <View>
            <Text style={[styles.sheetKicker, { color: colors.muted }]}>VVS Verbindung</Text>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text>
          </View>
          <Pressable onPress={onClose} style={[styles.iconButton, { backgroundColor: colors.input }]}>
            <X color={colors.muted} size={15} />
          </Pressable>
        </View>

        <InputGroup label="Name & Icon">
          <View style={styles.nameRow}>
            <TextInput maxLength={2} onChangeText={(icon) => onChange({ ...form, icon })} style={[styles.iconInput, { backgroundColor: colors.input, color: colors.text }]} value={form.icon} />
            <TextInput
              autoFocus
              onChangeText={(name) => onChange({ ...form, name })}
              placeholder="z.B. Zur Schwabstraße"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.nameInput, { backgroundColor: colors.input, color: colors.text }]}
              value={form.name}
            />
          </View>
        </InputGroup>

        <StopSearchGroup
          label="Von Haltestelle"
          onChange={(originQuery) => onChange({ ...form, originQuery, originStop: null })}
          onSelect={(originStop) => onChange({ ...form, originQuery: originStop.name, originStop })}
          placeholder="Universität"
          query={form.originStop?.name ?? form.originQuery}
          results={form.originStop ? [] : originResults}
          selected={form.originStop}
        />

        <StopSearchGroup
          label="Nach Haltestelle"
          onChange={(destinationQuery) => onChange({ ...form, destinationQuery, destinationStop: null })}
          onSelect={(destinationStop) => onChange({ ...form, destinationQuery: destinationStop.name, destinationStop })}
          placeholder="Schwabstraße"
          query={form.destinationStop?.name ?? form.destinationQuery}
          results={form.destinationStop ? [] : destinationResults}
          selected={form.destinationStop}
        />

        <Pressable disabled={!canSubmit || loading} onPress={onSubmit} style={({ pressed }) => [styles.submitButton, { backgroundColor: colors.primary, opacity: !canSubmit || loading ? 0.45 : pressed ? 0.78 : 1 }]}>
          {loading ? <ActivityIndicator color={colors.onAccent} size="small" /> : <Plus color={colors.onAccent} size={18} />}
          <Text style={styles.submitText}>{loading ? "Wird gespeichert" : submitLabel}</Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function StopSearchGroup({
  label,
  onChange,
  onSelect,
  placeholder,
  query,
  results,
  selected
}: {
  label: string;
  onChange: (value: string) => void;
  onSelect: (stop: TransitStop) => void;
  placeholder: string;
  query: string;
  results: TransitStop[];
  selected: TransitStop | null;
}) {
  const colors = useThemeColors();

  return (
    <InputGroup label={label}>
      <View style={[styles.searchBox, { backgroundColor: colors.input }]}>
        <Search color={colors.muted} size={17} />
        <TextInput onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} style={[styles.searchInput, { color: colors.text }]} value={query} />
      </View>
      {selected ? <Text style={[styles.selectedStop, { color: colors.primary }]}>{selected.name}</Text> : null}
      {results.map((stop) => (
        <StopResult key={stop.id} onSelect={onSelect} stop={stop} />
      ))}
    </InputGroup>
  );
}

function PlaceDetailSheet({
  loading,
  onClose,
  onDelete,
  onEdit,
  place
}: {
  loading: boolean;
  onClose: () => void;
  onDelete: (place: TransitOverviewPlace) => void;
  onEdit: (place: TransitOverviewPlace) => void;
  place: TransitOverviewPlace | null;
}) {
  const colors = useThemeColors();

  if (!place) return null;

  const distance = formatDistance(place.distanceKm);

  return (
    <BottomSheet onClose={onClose} visible={Boolean(place)}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <View style={styles.detailHeader}>
          <View style={styles.detailTitleBlock}>
            <Text style={[styles.detailTitle, { color: colors.text }]}>{place.name}</Text>
          </View>
          <View style={styles.detailActions}>
            <Pressable onPress={() => onEdit(place)} style={[styles.iconButton, { backgroundColor: colors.input }]}>
              <Pencil color={colors.textSoft} size={15} />
            </Pressable>
            <Pressable disabled={loading} onPress={() => onDelete(place)} style={[styles.iconButton, { backgroundColor: colors.dangerSoft }]}>
              <Trash2 color={colors.danger} size={15} />
            </Pressable>
            <Pressable onPress={onClose} style={[styles.iconButton, { backgroundColor: colors.input }]}>
              <X color={colors.muted} size={15} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.placeDetailHero, { backgroundColor: colors.input }]}>
          <View style={[styles.placeDetailIcon, { backgroundColor: colors.accentSoft }]}>
            <TransitIcon color={colors.primary} icon={place.icon} size={28} />
          </View>
          <View style={styles.placeDetailText}>
            <Text style={[styles.placeDetailLabel, { color: colors.muted }]}>Standortbereich</Text>
            <Text numberOfLines={2} style={[styles.placeDetailName, { color: colors.text }]}>
              {place.name}
            </Text>
          </View>
        </View>

        <View style={styles.placeMetricGrid}>
          <View style={[styles.placeMetric, { backgroundColor: colors.input }]}>
            <Text style={[styles.placeMetricLabel, { color: colors.muted }]}>Radius</Text>
            <Text style={[styles.placeMetricValue, { color: colors.text }]}>{place.radiusKm} km</Text>
          </View>
          <View style={[styles.placeMetric, { backgroundColor: colors.input }]}>
            <Text style={[styles.placeMetricLabel, { color: colors.muted }]}>Verbindungen</Text>
            <Text style={[styles.placeMetricValue, { color: colors.text }]}>{place.connections.length}</Text>
          </View>
          <View style={[styles.placeMetric, { backgroundColor: colors.input }]}>
            <Text style={[styles.placeMetricLabel, { color: colors.muted }]}>Entfernung</Text>
            <Text style={[styles.placeMetricValue, { color: colors.text }]}>{distance ?? "-"}</Text>
          </View>
        </View>

        <View style={styles.legList}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>Verbindungen</Text>
          {place.connections.length ? (
            place.connections.map((connection) => (
              <View key={connection.id} style={[styles.placeConnectionSummary, { backgroundColor: colors.input }]}>
                <TransitIcon color={colors.primary} icon={connection.icon} size={18} />
                <View style={styles.placeConnectionText}>
                  <Text numberOfLines={1} style={[styles.placeConnectionTitle, { color: colors.text }]}>
                    {connection.name}
                  </Text>
                  <Text numberOfLines={1} style={[styles.placeConnectionRoute, { color: colors.muted }]}>
                    {formatStopName(connection.originName)} → {formatStopName(connection.destinationName)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={[styles.emptySheetText, { color: colors.muted }]}>Noch keine Verbindungen hinterlegt.</Text>
          )}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function ConnectionDetailSheet({
  connection,
  loading,
  onClose,
  onDelete,
  onEdit
}: {
  connection: TransitActiveConnection | null;
  loading: boolean;
  onClose: () => void;
  onDelete: (connection: TransitActiveConnection) => void;
  onEdit: (connection: TransitActiveConnection) => void;
}) {
  const colors = useThemeColors();

  if (!connection) return null;

  const live = connection.live;
  const departure = live?.realtimeDeparture ?? live?.plannedDeparture ?? null;

  return (
    <BottomSheet onClose={onClose} visible={Boolean(connection)}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <View style={styles.detailHeader}>
          <View style={styles.detailTitleBlock}>
            <Text style={[styles.detailTitle, { color: colors.text }]}>{connection.name}</Text>
          </View>
          <View style={styles.detailActions}>
            <Pressable onPress={() => onEdit(connection)} style={[styles.iconButton, { backgroundColor: colors.input }]}>
              <Pencil color={colors.textSoft} size={15} />
            </Pressable>
            <Pressable disabled={loading} onPress={() => onDelete(connection)} style={[styles.iconButton, { backgroundColor: colors.dangerSoft }]}>
              <Trash2 color={colors.danger} size={15} />
            </Pressable>
            <Pressable onPress={onClose} style={[styles.iconButton, { backgroundColor: colors.input }]}>
              <X color={colors.muted} size={15} />
            </Pressable>
          </View>
        </View>

        {live ? (
          <>
            <View style={[styles.heroPanel, { backgroundColor: colors.input }]}>
              <View style={styles.heroLeft}>
                <Text style={[styles.nextLabel, { color: colors.muted }]}>Nächste Verbindung</Text>
                <Text style={[styles.nextValue, { color: colors.primary }]}>{formatCountdown(departure)}</Text>
                <Text style={[styles.nextDay, { color: colors.muted }]}>
                  {formatDay(departure)} · {live.durationMinutes ?? "--"} min · {live.interchanges} Umstieg(e)
                </Text>
                <View style={styles.plannedRow}>
                  <View>
                    <Text style={[styles.timeLabel, { color: colors.muted }]}>Geplant</Text>
                    <Text style={[styles.detailTime, { color: colors.text }]}>{formatTime(live.plannedDeparture)}</Text>
                  </View>
                  <View>
                    <Text style={[styles.timeLabel, { color: colors.muted }]}>Aktuell</Text>
                    <Text style={[styles.detailTime, { color: colors.text }]}>{formatTime(live.realtimeDeparture)}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.heroRight}>
                {live.legs.length ? live.legs.map((leg, index) => <LineBadge key={`${connection.id}-detail-${index}`} lineName={leg.lineName} productName={leg.productName} />) : <LineBadge lineName={live.lineName} productName={live.productName} />}
              </View>
            </View>

            <View style={styles.detailList}>
              <DetailRow label="Verspätung" value={formatDelay(live.delayMinutes)} />
              <DetailRow label="Ankunft" value={`${formatTime(live.realtimeArrival)} (${formatDay(live.realtimeArrival)})`} />
              <DetailRow label="Richtung" value={live.direction ?? "-"} />
            </View>

            <View style={styles.legList}>
              <Text style={[styles.sectionTitle, { color: colors.muted }]}>Komplette Verbindung</Text>
              {live.legs.length ? live.legs.map((leg, index) => <LegRow key={`${connection.id}-leg-${index}`} leg={leg} last={index === live.legs.length - 1} />) : <Text style={[styles.emptySheetText, { color: colors.muted }]}>Keine Teilstrecken gefunden.</Text>}
            </View>
          </>
        ) : (
          <Text style={[styles.emptySheetText, { color: colors.warning }]}>{connection.error ?? "Noch keine Live-Daten verfügbar."}</Text>
        )}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function LegRow({ last, leg }: { last: boolean; leg: TransitLeg }) {
  const colors = useThemeColors();

  return (
    <View style={styles.legRow}>
      <View style={styles.legRail}>
        <View style={[styles.legDot, { backgroundColor: colors.primary }]} />
        {!last ? <View style={[styles.legLine, { backgroundColor: colors.border }]} /> : null}
      </View>
      <View style={[styles.legCard, { backgroundColor: colors.input }]}>
        <View style={styles.legHeader}>
          <LineBadge lineName={leg.lineName} productName={leg.productName} size="small" />
          <View style={styles.legHeaderText}>
            <Text numberOfLines={1} style={[styles.legDirection, { color: colors.text }]}>
              {leg.direction ?? "-"}{leg.platform ? ` · ${leg.platform}` : ""}
            </Text>
          </View>
        </View>
        <View style={styles.legStops}>
          <Text numberOfLines={1} style={[styles.legStop, { color: colors.muted }]}>
            {formatStopName(leg.originName)}
          </Text>
          <View style={styles.legArrowRow}>
            <Text style={[styles.legArrow, { color: colors.muted }]}>↓</Text>
          </View>
          <Text numberOfLines={1} style={[styles.legStop, { color: colors.muted }]}>
            {formatStopName(leg.destinationName)}
          </Text>
        </View>
        <View style={styles.legTimes}>
          <Text style={[styles.legTime, { color: colors.text }]}>
            {formatTime(leg.plannedDeparture)} / {formatTime(leg.realtimeDeparture)}
          </Text>
          <Text style={[styles.legMeta, { color: colors.muted }]}>
            bis {formatTime(leg.realtimeArrival)} · {leg.durationMinutes ?? "--"} min · {formatDelay(leg.delayMinutes)}
          </Text>
        </View>
      </View>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const colors = useThemeColors();

  return (
    <View style={styles.detailRow}>
      <Text style={[styles.detailLabel, { color: colors.muted }]}>{label}</Text>
      <Text numberOfLines={1} style={[styles.detailValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function InputGroup({ children, label }: { children: React.ReactNode; label: string }) {
  const colors = useThemeColors();

  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.inputLabel, { color: colors.textSoft }]}>{label}</Text>
      {children}
    </View>
  );
}

export function TransitScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [detailPlace, setDetailPlace] = useState<TransitOverviewPlace | null>(null);
  const [editingPlace, setEditingPlace] = useState<TransitOverviewPlace | null>(null);
  const [editingConnection, setEditingConnection] = useState<TransitActiveConnection | null>(null);
  const [selectedConnection, setSelectedConnection] = useState<TransitActiveConnection | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [placeForm, setPlaceForm] = useState<PlaceForm>(initialPlaceForm);
  const [editPlaceForm, setEditPlaceForm] = useState<PlaceForm>(initialPlaceForm);
  const [connectionForm, setConnectionForm] = useState<ConnectionForm>(initialConnectionForm);

  const [locationResolved, setLocationResolved] = useState(false);
  const [expandedPlaceId, setExpandedPlaceId] = useState<string | null>(null);

  const readLocation = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") return null;

      // Last known position is available almost instantly, so distances show up right away.
      const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 });
      if (lastKnown) {
        setCoords({ latitude: lastKnown.coords.latitude, longitude: lastKnown.coords.longitude });
        setLocationResolved(true);
      }

      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const nextCoords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setCoords(nextCoords);
      return nextCoords;
    } catch {
      return null;
    } finally {
      setLocationResolved(true);
    }
  };

  useEffect(() => {
    void readLocation();
  }, []);

  const overview = useQuery({
    // Wait for the location so the first response already contains distances.
    enabled: Boolean(token && userId && locationResolved),
    placeholderData: keepPreviousData,
    queryFn: () => transitApi.overview(token, coords ?? undefined),
    queryKey: ["transit", "overview", userId, coords?.latitude, coords?.longitude],
    refetchInterval: 45_000
  });

  useEffect(() => {
    if (!selectedConnection || !overview.data) return;
    const updated = overview.data.places.flatMap((place) => place.connections).find((connection) => connection.id === selectedConnection.id) ?? null;
    setSelectedConnection(updated);
  }, [overview.data, selectedConnection?.id]);

  useEffect(() => {
    if (!detailPlace || !overview.data) return;
    const updated = overview.data.places.find((place) => place.id === detailPlace.id) ?? null;
    setDetailPlace(updated);
  }, [overview.data, detailPlace?.id]);

  const selectedPlace = useMemo(
    () => overview.data?.places.find((place) => place.id === selectedPlaceId) ?? overview.data?.places.find((place) => place.id === overview.data.activePlaceId) ?? overview.data?.places[0] ?? null,
    [overview.data, selectedPlaceId]
  );

  const originSearch = useQuery({
    enabled: Boolean(token && connectionForm.originQuery.trim().length >= 2 && !connectionForm.originStop),
    queryFn: () => transitApi.searchStops(token, connectionForm.originQuery.trim()),
    queryKey: ["transit", "stops", connectionForm.originQuery.trim()]
  });

  const destinationSearch = useQuery({
    enabled: Boolean(token && connectionForm.destinationQuery.trim().length >= 2 && !connectionForm.destinationStop),
    queryFn: () => transitApi.searchStops(token, connectionForm.destinationQuery.trim()),
    queryKey: ["transit", "stops", connectionForm.destinationQuery.trim()]
  });

  const placeCenterSearch = useQuery({
    enabled: Boolean(token && placeForm.centerQuery.trim().length >= 2 && !placeForm.centerStop),
    queryFn: () => transitApi.searchStops(token, placeForm.centerQuery.trim()),
    queryKey: ["transit", "stops", placeForm.centerQuery.trim()]
  });

  const editPlaceCenterSearch = useQuery({
    enabled: Boolean(token && editPlaceForm.centerQuery.trim().length >= 2 && !editPlaceForm.centerStop),
    queryFn: () => transitApi.searchStops(token, editPlaceForm.centerQuery.trim()),
    queryKey: ["transit", "stops", editPlaceForm.centerQuery.trim()]
  });

  const invalidateTransit = () => {
    queryClient.invalidateQueries({ queryKey: ["transit"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "today"] });
  };

  const createPlace = useMutation({
    mutationFn: async () => {
      const selectedStopCoords =
        typeof placeForm.centerStop?.latitude === "number" && typeof placeForm.centerStop.longitude === "number"
          ? { latitude: placeForm.centerStop.latitude, longitude: placeForm.centerStop.longitude }
          : null;
      if (placeForm.centerStop && !selectedStopCoords) {
        throw new Error("Für diese Haltestelle fehlen Koordinaten. Bitte suche die Haltestelle erneut.");
      }
      const currentCoords = selectedStopCoords ?? coords ?? (await readLocation());
      if (!currentCoords) throw new Error("Bitte Haltestelle auswählen oder Standort freigeben.");
      return transitApi.createPlace(token, {
        icon: placeForm.icon.trim() || undefined,
        latitude: currentCoords.latitude,
        longitude: currentCoords.longitude,
        name: placeForm.name.trim(),
        radiusKm: Number(placeForm.radiusKm)
      });
    },
    onError: (error) => Alert.alert("Ort konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (place) => {
      setPlaceForm(initialPlaceForm);
      setPlaceOpen(false);
      setSelectedPlaceId(place.id);
      invalidateTransit();
    }
  });

  const updatePlace = useMutation({
    mutationFn: () => {
      if (!editingPlace) throw new Error("Bitte Ort auswählen.");
      const selectedStopCoords =
        typeof editPlaceForm.centerStop?.latitude === "number" && typeof editPlaceForm.centerStop.longitude === "number"
          ? { latitude: editPlaceForm.centerStop.latitude, longitude: editPlaceForm.centerStop.longitude }
          : null;
      if (editPlaceForm.centerStop && !selectedStopCoords) {
        throw new Error("Für diese Haltestelle fehlen Koordinaten. Bitte suche die Haltestelle erneut.");
      }

      return transitApi.updatePlace(token, editingPlace.id, {
        icon: editPlaceForm.icon.trim() || undefined,
        latitude: selectedStopCoords?.latitude ?? editingPlace.latitude,
        longitude: selectedStopCoords?.longitude ?? editingPlace.longitude,
        name: editPlaceForm.name.trim(),
        radiusKm: Number(editPlaceForm.radiusKm)
      });
    },
    onError: (error) => Alert.alert("Ort konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (place) => {
      setEditingPlace(null);
      setEditPlaceForm(initialPlaceForm);
      setSelectedPlaceId(place.id);
      invalidateTransit();
    }
  });

  const createConnection = useMutation({
    mutationFn: () => {
      if (!selectedPlace) throw new Error("Bitte Ort auswählen.");
      return transitApi.createConnection(token, selectedPlace.id, {
        ...inputFromConnectionForm(connectionForm),
        sortOrder: selectedPlace.connections.length
      });
    },
    onError: (error) => Alert.alert("Verbindung konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setConnectionForm(initialConnectionForm);
      setConnectionOpen(false);
      invalidateTransit();
    }
  });

  const updateConnection = useMutation({
    mutationFn: (connection: TransitActiveConnection) => transitApi.updateConnection(token, connection.id, inputFromConnectionForm(connectionForm)),
    onError: (error) => Alert.alert("Verbindung konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setEditingConnection(null);
      setConnectionForm(initialConnectionForm);
      invalidateTransit();
    }
  });

  const removePlace = useMutation({
    mutationFn: (place: TransitOverviewPlace) => transitApi.removePlace(token, place.id),
    onError: (error) => Alert.alert("Ort konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (_result, place) => {
      if (detailPlace?.id === place.id) setDetailPlace(null);
      if (editingPlace?.id === place.id) setEditingPlace(null);
      invalidateTransit();
    }
  });

  const removeConnection = useMutation({
    mutationFn: (connection: TransitActiveConnection) => transitApi.removeConnection(token, connection.id),
    onError: (error) => Alert.alert("Verbindung konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setSelectedConnection(null);
      invalidateTransit();
    }
  });

  if (overview.isLoading || (!locationResolved && !overview.data)) {
    return <StateView title="Verbindungen werden geladen" type="loading" />;
  }

  if (overview.isError) {
    return <StateView message={overview.error.message} title="Bus & Bahn konnte nicht geladen werden" type="error" />;
  }

  const places = overview.data?.places ?? [];
  const activePlace = places.find((place) => place.id === overview.data?.activePlaceId) ?? null;
  const otherPlaces = places.filter((place) => place.id !== activePlace?.id);

  const renderPlaceCard = (place: TransitOverviewPlace, active: boolean) => (
    <PlaceCard
      key={place.id}
      active={active}
      onAddConnection={() => {
        setSelectedPlaceId(place.id);
        setConnectionForm(initialConnectionForm);
        setConnectionOpen(true);
      }}
      onHeaderPress={() => {
        if (active) {
          setSelectedPlaceId(place.id);
          setDetailPlace(place);
          return;
        }
        setExpandedPlaceId(null);
      }}
      onOpenConnection={setSelectedConnection}
      onOpenPlace={() => {
        setSelectedPlaceId(place.id);
        setDetailPlace(place);
      }}
      place={place}
    />
  );

  return (
    <>
      <Screen scroll={false}>
        <View style={styles.root}>
          <ScreenHeader
            actions={
              <IconButton
                accessibilityLabel="Abfahrten aktualisieren"
                active={overview.isFetching}
                icon={RefreshCw}
                onPress={() => {
                  void readLocation().then(() => overview.refetch());
                }}
                size={17}
              />
            }
            onBack={() => navigation?.goBack()}
            subtitle={`${places.length} ${places.length === 1 ? "Ort" : "Orte"} · ${places.reduce((total, place) => total + place.connections.length, 0)} Verbindungen`}
            title="Bus und Bahn"
          />

          <ScrollView contentContainerStyle={tui.content} showsVerticalScrollIndicator={false}>
            {places.length ? (
              <>
                <LocationBanner
                  activePlace={activePlace}
                  hasCoords={Boolean(coords)}
                  locationResolved={locationResolved}
                  updatedAt={overview.dataUpdatedAt}
                />

                {activePlace ? renderPlaceCard(activePlace, true) : null}

                {otherPlaces.length ? (
                  <View style={tui.section}>
                    <SectionTitle>{`${activePlace ? "Weitere Orte" : "Orte"} · ${otherPlaces.length}`}</SectionTitle>
                    {otherPlaces.some((place) => place.id === expandedPlaceId)
                      ? otherPlaces
                          .filter((place) => place.id === expandedPlaceId)
                          .map((place) => renderPlaceCard(place, false))
                      : null}
                    {otherPlaces.some((place) => place.id !== expandedPlaceId) ? (
                      <View style={[tui.group, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        {otherPlaces
                          .filter((place) => place.id !== expandedPlaceId)
                          .map((place, index) => (
                            <PlaceRow first={index === 0} key={place.id} onPress={() => setExpandedPlaceId(place.id)} place={place} />
                          ))}
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </>
            ) : (
              <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <MapPin color={colors.accentText} size={28} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>Noch keine Orte</Text>
                <Text style={[styles.emptyText, { color: colors.muted }]}>Tippe auf Ort und lege deinen ersten Standortbereich an.</Text>
              </View>
            )}
            <View style={styles.bottomSpacer} />
          </ScrollView>

          <Fab label="Ort" onPress={() => setPlaceOpen(true)} />
        </View>
      </Screen>

      <PlaceSheet
        coords={coords}
        form={placeForm}
        loading={createPlace.isPending}
        onChange={setPlaceForm}
        onClose={() => setPlaceOpen(false)}
        onSubmit={() => createPlace.mutate()}
        placeResults={placeCenterSearch.data?.locations ?? []}
        submitLabel="Ort speichern"
        title="Ort anlegen"
        visible={placeOpen}
      />
      <PlaceSheet
        coords={coords}
        form={editPlaceForm}
        hintText={editPlaceForm.centerStop ? "Die ausgewählte Haltestelle wird als neuer Mittelpunkt gespeichert." : "Ohne neue Haltestelle bleibt der bisherige Mittelpunkt erhalten."}
        loading={updatePlace.isPending}
        onChange={setEditPlaceForm}
        onClose={() => {
          setEditingPlace(null);
          setEditPlaceForm(initialPlaceForm);
        }}
        onSubmit={() => updatePlace.mutate()}
        placeResults={editPlaceCenterSearch.data?.locations ?? []}
        submitLabel="Änderungen speichern"
        title="Ort bearbeiten"
        visible={Boolean(editingPlace)}
      />
      <ConnectionSheet
        destinationResults={destinationSearch.data?.locations ?? []}
        form={connectionForm}
        loading={createConnection.isPending}
        onChange={setConnectionForm}
        onClose={() => setConnectionOpen(false)}
        onSubmit={() => createConnection.mutate()}
        originResults={originSearch.data?.locations ?? []}
        submitLabel="Verbindung speichern"
        title="Verbindung anlegen"
        visible={connectionOpen}
      />
      <ConnectionSheet
        destinationResults={destinationSearch.data?.locations ?? []}
        form={connectionForm}
        loading={updateConnection.isPending}
        onChange={setConnectionForm}
        onClose={() => setEditingConnection(null)}
        onSubmit={() => {
          if (editingConnection) updateConnection.mutate(editingConnection);
        }}
        originResults={originSearch.data?.locations ?? []}
        submitLabel="Änderungen speichern"
        title="Verbindung bearbeiten"
        visible={Boolean(editingConnection)}
      />
      <PlaceDetailSheet
        loading={removePlace.isPending || updatePlace.isPending}
        onClose={() => setDetailPlace(null)}
        onDelete={(place) =>
          Alert.alert("Ort löschen", `${place.name} inklusive Verbindungen löschen?`, [
            { style: "cancel", text: "Abbrechen" },
            { onPress: () => removePlace.mutate(place), style: "destructive", text: "Löschen" }
          ])
        }
        onEdit={(place) => {
          setEditPlaceForm(formFromPlace(place));
          setEditingPlace(place);
          setDetailPlace(null);
        }}
        place={detailPlace}
      />
      <ConnectionDetailSheet
        connection={selectedConnection}
        loading={removeConnection.isPending || updateConnection.isPending}
        onClose={() => setSelectedConnection(null)}
        onDelete={(connection) => removeConnection.mutate(connection)}
        onEdit={(connection) => {
          setConnectionForm(formFromConnection(connection));
          setEditingConnection(connection);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  bottomSpacer: {
    height: 104
  },
  customIcon: {
    fontFamily: fonts.bold,
    lineHeight: 24
  },
  detailActions: {
    flexDirection: "row",
    gap: 8
  },
  detailHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between"
  },
  detailLabel: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  detailList: {
    gap: 10
  },
  detailRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
    minHeight: 28
  },
  detailTime: {
    fontSize: 20,
    fontFamily: fonts.bold
  },
  detailTitle: {
    fontSize: 24,
    fontFamily: fonts.bold,
    lineHeight: 30
  },
  detailTitleBlock: {
    flex: 1,
    gap: 2
  },
  detailValue: {
    flexShrink: 1,
    fontSize: 14,
    fontFamily: fonts.bold,
    textAlign: "right"
  },
  emptySheetText: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    lineHeight: 20
  },
  emptyState: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
    padding: 24
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center"
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: fonts.bold
  },
  heroLeft: {
    flex: 1,
    gap: 6,
    minWidth: 0
  },
  heroPanel: {
    borderRadius: 20,
    flexDirection: "row",
    gap: 14,
    padding: 14
  },
  heroRight: {
    alignItems: "flex-end",
    flexWrap: "wrap",
    gap: 7,
    justifyContent: "center",
    maxWidth: 110
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 14,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  iconInput: {
    borderRadius: 16,
    fontSize: 22,
    fontFamily: fonts.bold,
    height: 54,
    textAlign: "center",
    width: 54
  },
  inputGroup: {
    gap: 8
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: fonts.bold
  },
  legCard: {
    borderRadius: 16,
    flex: 1,
    gap: 10,
    padding: 12
  },
  legDot: {
    borderRadius: 5,
    height: 10,
    width: 10
  },
  legArrow: {
    fontSize: 25,
    fontFamily: fonts.bold,
    lineHeight: 25
  },
  legArrowRow: {
    paddingLeft: 15,
    minHeight: 30,
    width: "50%"
  },
  legDirection: {
    fontSize: 14,
    fontFamily: fonts.bold
  },
  legHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9
  },
  legHeaderText: {
    flex: 1,
    minWidth: 0
  },
  legLine: {
    flex: 1,
    marginVertical: 4,
    width: 2
  },
  legList: {
    gap: 10
  },
  legMeta: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  legRail: {
    alignItems: "center",
    width: 14
  },
  legRow: {
    flexDirection: "row",
    gap: 10,
    minHeight: 90
  },
  legStop: {
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  legStops: {
    gap: 3,
    paddingLeft: 0
  },
  legTime: {
    fontSize: 15,
    fontFamily: fonts.bold
  },
  legTimes: {
    gap: 2
  },
  lineBadge: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 32,
    minWidth: 42,
    paddingHorizontal: 8
  },
  lineBadgeSmall: {
    minHeight: 25,
    minWidth: 34,
    paddingHorizontal: 6
  },
  lineBadgeText: {
    color: overlay.onFill,
    fontSize: 13,
    fontFamily: fonts.bold
  },
  lineBadgeTextSmall: {
    fontSize: 11
  },
  locationHint: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 10,
    padding: 12
  },
  locationHintText: {
    flex: 1,
    fontSize: 13,
    fontFamily: fonts.semibold,
    lineHeight: 18
  },
  nameInput: {
    flex: 1
  },
  nameRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  nextDay: {
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  nextLabel: {
    fontSize: 11,
    fontFamily: fonts.bold,
    textTransform: "uppercase"
  },
  nextValue: {
    fontSize: 34,
    fontFamily: fonts.bold,
    lineHeight: 39
  },
  placeConnectionRoute: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  placeConnectionSummary: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 12
  },
  placeConnectionText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  placeConnectionTitle: {
    fontSize: 14,
    fontFamily: fonts.bold
  },
  placeDetailHero: {
    alignItems: "center",
    borderRadius: 18,
    flexDirection: "row",
    gap: 12,
    padding: 14
  },
  placeDetailIcon: {
    alignItems: "center",
    borderRadius: 17,
    height: 52,
    justifyContent: "center",
    width: 52
  },
  placeDetailLabel: {
    fontSize: 11,
    fontFamily: fonts.bold,
    textTransform: "uppercase"
  },
  placeDetailName: {
    fontSize: 18,
    fontFamily: fonts.bold,
    lineHeight: 23
  },
  placeDetailText: {
    flex: 1,
    gap: 3,
    minWidth: 0
  },
  placeMetric: {
    borderRadius: 14,
    flex: 1,
    gap: 4,
    minHeight: 70,
    minWidth: 96,
    padding: 12
  },
  placeMetricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  placeMetricLabel: {
    fontSize: 11,
    fontFamily: fonts.bold,
    textTransform: "uppercase"
  },
  placeMetricValue: {
    fontSize: 16,
    fontFamily: fonts.bold
  },
  plannedRow: {
    flexDirection: "row",
    gap: 22,
    paddingTop: 2
  },
  pressed: {
    opacity: 0.72
  },
  root: {
    flex: 1,
    gap: 16
  },
  searchBox: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 14
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: fonts.semibold,
    minHeight: 44
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: fonts.bold,
    textTransform: "uppercase"
  },
  selectedStop: {
    fontSize: 13,
    fontFamily: fonts.bold
  },
  sheetContent: {
    gap: 16,
    paddingBottom: 24,
    paddingHorizontal: 20
  },
  sheetHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sheetKicker: {
    fontSize: 11,
    fontFamily: fonts.bold,
    textTransform: "uppercase"
  },
  sheetTitle: {
    fontSize: 24,
    fontFamily: fonts.bold,
    lineHeight: 31
  },
  stopMeta: {
    fontSize: 11,
    fontFamily: fonts.bold
  },
  stopResult: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 44
  },
  stopSubtitle: {
    fontSize: 12,
    fontFamily: fonts.bold
  },
  stopText: {
    flex: 1,
    gap: 2
  },
  stopTitle: {
    fontSize: 14,
    fontFamily: fonts.bold
  },
  submitButton: {
    alignItems: "center",
    borderRadius: 17,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52
  },
  submitText: {
    color: overlay.onFill,
    fontSize: 15,
    fontFamily: fonts.bold
  },
  textInput: {
    borderRadius: 16,
    fontSize: 16,
    fontFamily: fonts.semibold,
    minHeight: 54,
    paddingHorizontal: 14
  },
  timeLabel: {
    fontSize: 11,
    fontFamily: fonts.semibold,
    textTransform: "uppercase"
  }
});

const tui = StyleSheet.create({
  addConnection: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 6,
    height: 48,
    justifyContent: "center"
  },
  addConnectionText: {
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  badgeStep: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4
  },
  badges: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4
  },
  banner: {
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10
  },
  bannerDot: {
    borderRadius: 4,
    height: 8,
    width: 8
  },
  bannerMeta: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: "hidden"
  },
  cardActive: {
    borderWidth: 1.5
  },
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    padding: 14
  },
  clock: {
    fontSize: 12,
    fontFamily: fonts.semibold
  },
  connection: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 72,
    paddingVertical: spacing.md
  },
  connectionName: {
    fontSize: 15,
    fontFamily: fonts.semibold
  },
  connectionRoute: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  connectionText: {
    flex: 1,
    gap: 4,
    minWidth: 0
  },
  connectionTime: {
    alignItems: "flex-end",
    gap: 3,
    maxWidth: "40%"
  },
  connections: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginHorizontal: 14
  },
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.sm
  },
  countdown: {
    fontSize: 22,
    fontFamily: fonts.bold,
    lineHeight: 26
  },
  group: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 14
  },
  moreButton: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  placeIcon: {
    alignItems: "center",
    borderRadius: 13,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  placeMeta: {
    fontSize: 12,
    fontFamily: fonts.medium
  },
  placeName: {
    ...typography.section
  },
  placeRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64
  },
  placeRowIcon: {
    alignItems: "center",
    borderRadius: 11,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  placeRowName: {
    fontSize: 15,
    fontFamily: fonts.semibold
  },
  placeText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  pressed: {
    opacity: 0.7
  },
  section: {
    gap: spacing.sm
  }
});
