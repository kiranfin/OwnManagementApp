import { useWatchBadges } from "../../hooks/useWatchBadges";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { watchlistApi } from "../../api/watchlist.api";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { WatchEpisode, WatchItem } from "../../types";
import { isUpcoming, mediaLabels, nextEpisode, progressInfo, releaseCountdown } from "../../utils/watchlist";
import { Card } from "../ui/Card";
import { Check, ChevronRight } from "../ui/icons";
import { StatusPill } from "../ui/StatusPill";
import { SectionTitle } from "../ui/Typography";
import { ItemTile } from "./WatchCover";
import { fonts } from "../../theme/fonts";

const CONTINUE_LIMIT = 2;
const UPCOMING_LIMIT = 2;

function releaseTime(item: WatchItem) {
  return item.releaseDate ? new Date(item.releaseDate).getTime() : Number.POSITIVE_INFINITY;
}

function ContinueRow({ item, loading, onMarkWatched }: { item: WatchItem; loading: boolean; onMarkWatched: (episode: WatchEpisode) => void }) {
  const colors = useThemeColors();
  const next = nextEpisode(item);
  const progress = progressInfo(item);
  const subtitle = next
    ? `Staffel ${next.season.seasonNumber} · Folge ${next.episode.episodeNumber} von ${next.seasonTotal}`
    : progress?.label ?? mediaLabels[item.mediaType];

  return (
    <View style={styles.row}>
      <ItemTile item={item} />
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={[styles.rowTitle, { color: colors.text }]}>
          {item.title}
        </Text>
        <Text numberOfLines={1} style={[styles.rowMeta, { color: colors.muted }]}>
          {subtitle}
        </Text>
        {progress ? (
          <View style={[styles.track, { backgroundColor: colors.input }]}>
            <View style={[styles.fill, { backgroundColor: colors.primary, width: `${Math.round(Math.min(1, progress.ratio) * 100)}%` }]} />
          </View>
        ) : null}
      </View>
      {next ? (
        <Pressable
          accessibilityLabel={`${item.title}: Folge ${next.episode.episodeNumber} gesehen`}
          accessibilityRole="button"
          disabled={loading}
          hitSlop={6}
          onPress={(event) => {
            event.stopPropagation();
            onMarkWatched(next.episode);
          }}
          style={({ pressed }) => [styles.checkButton, { backgroundColor: colors.accentSoft }, (pressed || loading) && styles.pressed]}
        >
          <Check color={colors.accentText} size={18} strokeWidth={2.6} />
        </Pressable>
      ) : null}
    </View>
  );
}

function UpcomingRow({ first, item }: { first: boolean; item: WatchItem }) {
  const badges = useWatchBadges();
  const colors = useThemeColors();
  const date = item.releaseDate ? new Date(item.releaseDate) : null;
  const weekday = date ? date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "").toUpperCase() : "";
  const tileBackground = first ? colors.accentSoft : colors.input;
  const tileColor = first ? colors.accentText : colors.textSoft;

  return (
    <View style={styles.row}>
      <View style={[styles.dateTile, { backgroundColor: tileBackground }]}>
        <Text style={[styles.dateWeekday, { color: tileColor }]}>{weekday}</Text>
        <Text style={[styles.dateDay, { color: tileColor }]}>{date ? date.getDate() : ""}</Text>
      </View>
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={[styles.rowTitle, { color: colors.text }]}>
          {item.title}
        </Text>
        <View style={styles.metaLine}>
          <View style={[styles.dot, { backgroundColor: badges.media[item.mediaType].text }]} />
          <Text numberOfLines={1} style={[styles.rowMeta, { color: colors.muted }]}>
            {item.platform ? `${mediaLabels[item.mediaType]} · ${item.platform}` : mediaLabels[item.mediaType]}
          </Text>
        </View>
      </View>
      <StatusPill label={releaseCountdown(item.releaseDate)} tone={first ? "accent" : "neutral"} />
    </View>
  );
}

/**
 * Watchlist on Heute: the entries you are watching with a button for the next episode, and the next releases.
 * Shares the query with the Watchlist screen. Renders nothing while loading, on errors or when both lists are empty.
 */
export function TodayWatchlistCard({ onPress }: { onPress: () => void }) {
  const colors = useThemeColors();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  const items = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => watchlistApi.list(token),
    queryKey: ["watchlist", userId]
  });

  const markWatched = useMutation({
    mutationFn: (episode: WatchEpisode) => watchlistApi.updateEpisode(token, episode.id, { watched: true }),
    onError: (error) => Alert.alert("Folge konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["watchlist"] })
  });

  const all = items.data ?? [];
  const watching = all.filter((item) => item.status === "WATCHING");
  // Entries with an open episode first, they are the ones the check button works for.
  const continueItems = [...watching].sort((a, b) => Number(Boolean(nextEpisode(b))) - Number(Boolean(nextEpisode(a)))).slice(0, CONTINUE_LIMIT);
  const upcoming = all.filter(isUpcoming).sort((a, b) => releaseTime(a) - releaseTime(b));
  const upcomingItems = upcoming.slice(0, UPCOMING_LIMIT);

  if (!continueItems.length && !upcomingItems.length) return null;

  const summary = [watching.length ? `${watching.length} am Schauen` : null, upcoming.length ? `${upcoming.length} demnächst` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Watchlist</Text>
        <Text numberOfLines={1} style={[styles.summary, { color: colors.muted }]}>
          {summary}
        </Text>
        <ChevronRight color={colors.muted} size={18} />
      </View>

      {continueItems.length ? (
        <View style={styles.group}>
          <SectionTitle>Weiter schauen</SectionTitle>
          {continueItems.map((item) => (
            <ContinueRow item={item} key={item.id} loading={markWatched.isPending} onMarkWatched={(episode) => markWatched.mutate(episode)} />
          ))}
        </View>
      ) : null}

      {upcomingItems.length ? (
        <View style={[styles.group, continueItems.length ? { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md } : null]}>
          <SectionTitle>Demnächst</SectionTitle>
          {upcomingItems.map((item, index) => (
            <UpcomingRow first={index === 0} item={item} key={item.id} />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: 14
  },
  checkButton: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  dateDay: {
    fontSize: 17,
    fontFamily: fonts.bold,
    lineHeight: 19
  },
  dateTile: {
    alignItems: "center",
    borderRadius: radius.sm,
    height: 44,
    justifyContent: "center",
    width: 40
  },
  dateWeekday: {
    fontSize: 10,
    fontFamily: fonts.bold,
    letterSpacing: 0.4
  },
  dot: {
    borderRadius: 4,
    height: 7,
    width: 7
  },
  fill: {
    borderRadius: radius.full,
    height: 4
  },
  group: {
    gap: 10
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  metaLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  pressed: {
    opacity: 0.6
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 44
  },
  rowMeta: {
    ...typography.meta,
    flexShrink: 1
  },
  rowText: {
    flex: 1,
    gap: 3,
    minWidth: 0
  },
  rowTitle: {
    ...typography.body,
    fontFamily: fonts.semibold
  },
  summary: {
    ...typography.meta,
    flexShrink: 1
  },
  title: {
    ...typography.section,
    flex: 1
  },
  track: {
    borderRadius: radius.full,
    height: 4,
    marginTop: 3,
    overflow: "hidden"
  }
});
