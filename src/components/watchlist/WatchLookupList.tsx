import { useWatchBadges } from "../../hooks/useWatchBadges";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { memo, useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { WatchLookupResult, watchlistApi } from "../../api/watchlist.api";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { mediaLabels } from "../../utils/watchlist";
import { mediaIcons } from "./WatchCover";
import { fonts } from "../../theme/fonts";

/** Waits until typing pauses, so not every key press asks the backend. */
const DEBOUNCE_MS = 450;
const MIN_LENGTH = 2;
/** Results shown before "Weitere anzeigen". */
const COLLAPSED_COUNT = 5;

function useDebouncedValue(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [delay, value]);

  return debounced;
}

/**
 * Movies, series and anime from public databases that match the typed title.
 * Picking one fills in the form (type, genres, cover, release date, platform).
 */
export function WatchLookupList({ onPick, query }: { onPick: (result: WatchLookupResult) => void; query: string }) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const term = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  const [expanded, setExpanded] = useState(false);
  const enabled = term.length >= MIN_LENGTH && query.trim().length >= MIN_LENGTH;

  const results = useQuery({
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => watchlistApi.lookup(token, term),
    queryKey: ["watchlist", "lookup", term.toLowerCase()],
    retry: false,
    staleTime: 30 * 60 * 1000
  });

  useEffect(() => setExpanded(false), [term]);

  if (!enabled) return null;

  const list = results.data ?? [];
  const visible = expanded ? list : list.slice(0, COLLAPSED_COUNT);
  const hidden = list.length - visible.length;
  const waiting = results.isFetching || term !== query.trim();

  return (
    <View style={[styles.box, { backgroundColor: colors.input }]}>
      <View style={styles.header}>
        <Text style={[styles.headerText, { color: colors.muted }]}>Online gefunden</Text>
        {waiting ? <ActivityIndicator color={colors.muted} size="small" /> : null}
      </View>

      {results.isError && !list.length ? (
        <Text style={[styles.message, { color: colors.muted }]}>Die Suche ist gerade nicht erreichbar. Du kannst den Eintrag trotzdem selbst ausfüllen.</Text>
      ) : results.isSuccess && !list.length && !waiting ? (
        <Text style={[styles.message, { color: colors.muted }]}>Nichts gefunden. Du kannst den Eintrag trotzdem selbst ausfüllen.</Text>
      ) : null}

      {visible.map((result) => (
        <LookupRow key={result.id} onPick={onPick} result={result} />
      ))}

      {hidden > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setExpanded(true)}
          style={({ pressed }) => [styles.more, { borderTopColor: colors.border }, pressed && styles.pressed]}
        >
          <Text style={[styles.moreText, { color: colors.accentText }]}>{`Weitere ${hidden} anzeigen`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const LookupRow = memo(function LookupRow({ onPick, result }: { onPick: (result: WatchLookupResult) => void; result: WatchLookupResult }) {
  const colors = useThemeColors();
  const badges = useWatchBadges();
  const mediaColors = badges.media[result.mediaType];
  const meta = [result.year ? String(result.year) : null, result.genres.slice(0, 3).join(", ") || null, result.platform].filter(Boolean).join(" · ");

  return (
    <Pressable
      accessibilityLabel={`${result.title}, ${mediaLabels[result.mediaType]}${result.year ? `, ${result.year}` : ""} übernehmen`}
      accessibilityRole="button"
      onPress={() => onPick(result)}
      style={({ pressed }) => [styles.row, { borderTopColor: colors.border }, pressed && styles.pressed]}
    >
      <LookupCover result={result} />
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
          {result.title}
        </Text>
        {result.originalTitle ? (
          <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
            {result.originalTitle}
          </Text>
        ) : null}
        <Text numberOfLines={1} style={[styles.meta, { color: colors.muted }]}>
          <Text style={[styles.type, { color: mediaColors.text }]}>{mediaLabels[result.mediaType]}</Text>
          {meta ? ` · ${meta}` : ""}
        </Text>
      </View>
    </Pressable>
  );
});

function LookupCover({ result }: { result: WatchLookupResult }) {
  const badges = useWatchBadges();
  const colors = useThemeColors();
  const [failed, setFailed] = useState(false);

  if (!result.coverUrl || failed) {
    const Icon = mediaIcons[result.mediaType];
    return (
      <View style={[styles.cover, styles.placeholder, { backgroundColor: badges.media[result.mediaType].background }]}>
        <Icon color={badges.media[result.mediaType].text} size={18} strokeWidth={2.1} />
      </View>
    );
  }

  return (
    <Image
      onError={() => setFailed(true)}
      resizeMethod="resize"
      resizeMode="cover"
      source={{ uri: result.coverUrl }}
      style={[styles.cover, { backgroundColor: colors.card }]}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.md,
    overflow: "hidden"
  },
  cover: {
    borderRadius: 8,
    height: 54,
    width: 38
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 36,
    paddingHorizontal: spacing.md
  },
  headerText: {
    ...typography.overline
  },
  message: {
    ...typography.meta,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md
  },
  meta: {
    ...typography.meta
  },
  more: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    minHeight: 44
  },
  moreText: {
    fontSize: 14,
    fontFamily: fonts.semibold
  },
  placeholder: {
    alignItems: "center",
    justifyContent: "center"
  },
  pressed: {
    opacity: 0.6
  },
  row: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 72,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  rowText: {
    flex: 1,
    gap: 2
  },
  title: {
    ...typography.body,
    fontFamily: fonts.semibold
  },
  type: {
    fontFamily: fonts.semibold
  }
});
