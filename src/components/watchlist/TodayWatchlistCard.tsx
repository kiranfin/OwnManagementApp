import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, View } from "react-native";
import { watchlistApi } from "../../api/watchlist.api";
import { useWatchlistData } from "../../hooks/useWatchlist";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { WatchEpisode, WatchItem } from "../../types";
import { isUpcoming, mediaLabels, nextEpisode, progressInfo, releaseCountdown } from "../../utils/watchlist";
import { Card } from "../ui/Card";
import { Check, ChevronRight } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { ProgressBar } from "../ui/ProgressBar";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { WatchCover } from "./WatchCover";

const CONTINUE_LIMIT = 2;
const UPCOMING_LIMIT = 2;

function releaseTime(item: WatchItem) {
  return item.releaseDate ? new Date(item.releaseDate).getTime() : Number.POSITIVE_INFINITY;
}

function ContinueRow({ item, loading, onMarkWatched }: { item: WatchItem; loading: boolean; onMarkWatched: (episode: WatchEpisode) => void }) {
  const next = nextEpisode(item);
  const progress = progressInfo(item);
  const subtitle = next ? `Staffel ${next.season.seasonNumber}, Folge ${next.episode.episodeNumber} von ${next.seasonTotal}` : progress?.label ?? mediaLabels[item.mediaType];

  return (
    <View className="min-h-14 flex-row items-center gap-3">
      <WatchCover item={item} size="thumb" />
      <View className="min-w-0 flex-1 gap-1">
        <View>
          <Text numberOfLines={1} variant="body">
            {item.title}
          </Text>
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {subtitle}
          </Text>
        </View>
        {progress ? <ProgressBar value={progress.ratio} /> : null}
      </View>
      {next ? <IconButton accessibilityLabel={`${item.title}: Folge ${next.episode.episodeNumber} gesehen`} disabled={loading} icon={Check} onPress={() => onMarkWatched(next.episode)} tone="sunken" /> : null}
    </View>
  );
}

function UpcomingRow({ first, item }: { first: boolean; item: WatchItem }) {
  return (
    <View className="min-h-14 flex-row items-center gap-3">
      <WatchCover item={item} size="thumb" />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="body">
          {item.title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {[mediaLabels[item.mediaType], item.platform].filter(Boolean).join(", ")}
        </Text>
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
  const tokens = useTokens();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const queryClient = useQueryClient();
  const { items } = useWatchlistData();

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

  const summary = [watching.length ? `${watching.length} am Schauen` : null, upcoming.length ? `${upcoming.length} demnächst` : null].filter(Boolean).join(", ");

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-center gap-2">
        <Text className="flex-1" variant="h5">
          Watchlist
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {summary}
        </Text>
        <ChevronRight color={tokens.inkMuted} size={18} />
      </View>

      {continueItems.length ? (
        <View className="gap-2">
          <Text tone="muted" variant="caption">
            Weiter schauen
          </Text>
          {continueItems.map((item) => (
            <ContinueRow item={item} key={item.id} loading={markWatched.isPending} onMarkWatched={(episode) => markWatched.mutate(episode)} />
          ))}
        </View>
      ) : null}

      {upcomingItems.length ? (
        <View className={`gap-2 ${continueItems.length ? "border-t border-line pt-3" : ""}`}>
          <Text tone="muted" variant="caption">
            Demnächst
          </Text>
          {upcomingItems.map((item, index) => (
            <UpcomingRow first={index === 0} item={item} key={item.id} />
          ))}
        </View>
      ) : null}
    </Card>
  );
}
