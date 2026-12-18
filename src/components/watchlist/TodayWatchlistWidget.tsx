import { useState } from "react";
import { Platform, View } from "react-native";
import { useWatchlistData } from "../../hooks/useWatchlist";
import { widgetCoverLayerOpacity } from "../../theme/tokens";
import { WatchItem } from "../../types";
import { isUpcoming, mediaLabels, nextEpisode, progressInfo, releaseCountdown } from "../../utils/watchlist";
import { nextEpisodeText } from "../../utils/watchSync";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";
import { Text } from "../ui/Text";
import { CoverImage } from "./WatchCover";

const TONE = "plum";
/** Android softens the photo a little, so the text on top stays calm. */
const COVER_BLUR_RADIUS = Platform.OS === "android" ? 2 : undefined;

function releaseTime(item: WatchItem) {
  return item.releaseDate ? new Date(item.releaseDate).getTime() : Number.POSITIVE_INFINITY;
}

/** What the tile shows: the entry you are watching (one with an open episode first), else the next release. A caught up entry names its next announced episode. */
function pick(items: WatchItem[]) {
  const watching = items.filter((item) => item.status === "WATCHING").sort((a, b) => Number(Boolean(nextEpisode(b))) - Number(Boolean(nextEpisode(a))));
  if (watching[0]) {
    const item = watching[0];
    const next = nextEpisode(item);
    const progress = progressInfo(item);
    const subtitle = next
      ? `S${next.season.seasonNumber}, Folge ${next.episode.episodeNumber} von ${next.seasonTotal}`
      : (nextEpisodeText(item) ?? progress?.label ?? mediaLabels[item.mediaType]);
    return { coverUrl: item.coverUrl, progress: progress?.ratio ?? null, subtitle, title: item.title, heading: "Weiter schauen" };
  }
  const upcoming = items.filter(isUpcoming).sort((a, b) => releaseTime(a) - releaseTime(b))[0];
  if (!upcoming) return null;
  return { coverUrl: upcoming.coverUrl, progress: null, subtitle: releaseCountdown(upcoming.releaseDate), title: upcoming.title, heading: "Demnächst" };
}

/**
 * Watchlist tile on Heute, half width next to the server: what you are watching with its progress, or the next release.
 * Shares the query with the Watchlist screen. Renders nothing while loading, on errors or when there is nothing to show.
 */
export function TodayWatchlistWidget({ onCreate, onPress }: { onCreate: () => void; onPress: () => void }) {
  const { items } = useWatchlistData();
  const shown = pick(items.data ?? []);
  const [failedCover, setFailedCover] = useState<string | null>(null);

  if (!shown) return null;

  // The cover lies under a plum layer, so it only shines through. A cover that cannot be loaded leaves the plain tile.
  const background =
    shown.coverUrl && shown.coverUrl !== failedCover ? (
      <>
        <CoverImage blurRadius={COVER_BLUR_RADIUS} className="absolute inset-0 size-full" coverUrl={shown.coverUrl} onError={() => setFailedCover(shown.coverUrl)} />
        <View className="absolute inset-0 bg-tag-plum" style={{ opacity: widgetCoverLayerOpacity }} />
      </>
    ) : undefined;

  return (
    <TodayWidget accessibilityLabel={`${shown.heading}: ${shown.title}, ${shown.subtitle}`} background={background} createLabel="Eintrag anlegen" onCreate={onCreate} onPress={onPress} size="half" tone={TONE}>
      <TodayWidgetHeader title={shown.heading} tone={TONE} />
      <View>
        <Text className={todayWidgetText[TONE]} numberOfLines={2} variant="h5">
          {shown.title}
        </Text>
        <Text className={todayWidgetText[TONE]} numberOfLines={1} variant="bodyS">
          {shown.subtitle}
        </Text>
      </View>
      {shown.progress !== null ? (
        <View className="h-1.5 overflow-hidden rounded-full bg-surface">
          <View className="h-full rounded-full bg-tag-plum-text" style={{ width: `${Math.round(Math.min(1, Math.max(0, shown.progress)) * 100)}%` }} />
        </View>
      ) : null}
    </TodayWidget>
  );
}
