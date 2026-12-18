import { memo } from "react";
import { Pressable, View } from "react-native";
import { overlay } from "../../theme/tokens";
import { WatchEpisode, WatchItem } from "../../types";
import {
  daysUntilRelease,
  formatShortReleaseDate,
  isUpcoming,
  mediaLabels,
  nextEpisode,
  progressInfo,
  releaseCountdown,
  statusLabels,
  statusTones
} from "../../utils/watchlist";
import { nextEpisodeText } from "../../utils/watchSync";
import { Button } from "../ui/Button";
import { Plus, Star } from "../ui/icons";
import { ProgressBar } from "../ui/ProgressBar";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { WatchCover } from "./WatchCover";
import { PressableScale } from "../ui/PressableScale";

/** Release pills are accented when the date is close, neutral otherwise. */
const SOON_DAYS = 30;

type ItemPress = (item: WatchItem) => void;

/** One row of a rounded card group. The card is drawn per row so a FlatList can virtualize the rows. */
export function GroupRow({ children, first, last }: { children: React.ReactNode; first: boolean; last: boolean }) {
  return (
    <View className={`border-x border-line bg-surface ${first ? "rounded-t-md border-t" : ""} ${last ? "rounded-b-md border-b" : ""}`}>
      {first ? null : <View className="ml-4 h-px bg-line" />}
      {children}
    </View>
  );
}

function rowMeta(item: WatchItem) {
  if (isUpcoming(item)) {
    return [mediaLabels[item.mediaType], item.platform, `ab ${formatShortReleaseDate(item.releaseDate)}`].filter(Boolean).join(", ");
  }

  // An announced episode ("Folge 7 · Do") says more than the progress while the entry is still running.
  const announced = item.status === "COMPLETED" ? null : nextEpisodeText(item);
  if (announced) return announced;

  const seasons = item.seasons.length;
  const detail = progressInfo(item)?.label ?? (seasons ? `${seasons} ${seasons === 1 ? "Staffel" : "Staffeln"}` : item.platform);
  return [detail, item.rating ? `${item.rating}/10` : ""].filter(Boolean).join(" · ");
}

/** Library and upcoming entry: cover, title with a short line, and the status (or release countdown) as the pill. */
export const WatchListRow = memo(function WatchListRow({ item, onPress }: { item: WatchItem; onPress: ItemPress }) {
  const upcoming = isUpcoming(item);
  const days = daysUntilRelease(item.releaseDate);

  return (
    <Pressable accessibilityRole="button" className="min-h-[76px] flex-row items-center gap-3 px-3 py-2.5 active:bg-surface-sunken" onPress={() => onPress(item)}>
      <WatchCover item={item} size="thumb" />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={1} variant="body">
          {item.title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {rowMeta(item)}
        </Text>
      </View>
      {upcoming ? (
        <StatusPill label={releaseCountdown(item.releaseDate)} tone={days !== null && days <= SOON_DAYS ? "accent" : "neutral"} />
      ) : (
        <StatusPill label={statusLabels[item.status]} tone={statusTones[item.status]} />
      )}
    </Pressable>
  );
});

/** Card of "Weiter schauen": cover, next episode, progress and the one button that marks it as watched. */
export function ContinueCard({
  item,
  markingIds,
  onMarkWatched,
  onPress
}: {
  item: WatchItem;
  /** Episodes whose "gesehen" is on its way, only their button is disabled. */
  markingIds: ReadonlySet<string>;
  onMarkWatched: (episode: WatchEpisode) => void;
  onPress: ItemPress;
}) {
  const next = nextEpisode(item);
  const progress = progressInfo(item);
  const subtitle = next ? `S${next.season.seasonNumber}, Folge ${next.episode.episodeNumber} von ${next.seasonTotal}` : progress?.label ?? mediaLabels[item.mediaType];

  return (
    <PressableScale accessibilityRole="button" className="w-[150px] gap-2 rounded-md border border-line bg-surface p-2.5" onPress={() => onPress(item)}>
      <WatchCover item={item} size="card" />
      <View>
        <Text numberOfLines={1} variant="labelS">
          {item.title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="caption">
          {subtitle}
        </Text>
      </View>
      {progress ? <ProgressBar value={progress.ratio} /> : null}
      {next ? (
        <Button block disabled={markingIds.has(next.episode.id)} icon={Plus} onPress={() => onMarkWatched(next.episode)} size="sm" variant="secondary">
          {`Folge ${next.episode.episodeNumber}`}
        </Button>
      ) : null}
    </PressableScale>
  );
}

/** Cover card of the grid view: poster with the rating on top, title and status below. */
export const GridTile = memo(function GridTile({ item, onPress }: { item: WatchItem; onPress: ItemPress }) {
  return (
    <Pressable accessibilityRole="button" className="flex-1 gap-1 active:opacity-70" onPress={() => onPress(item)}>
      <View>
        <WatchCover item={item} size="grid" />
        {item.rating ? (
          <View className="absolute right-1.5 top-1.5 flex-row items-center gap-1 rounded-full px-2 py-0.5" style={{ backgroundColor: overlay.photoPill }}>
            <Star color={overlay.onFill} fill={overlay.onFill} size={10} />
            <Text style={{ color: overlay.onFill }} variant="caption">
              {item.rating}
            </Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} variant="labelS">
        {item.title}
      </Text>
      <Text numberOfLines={1} tone={statusTones[item.status]} variant="caption">
        {statusLabels[item.status]}
      </Text>
    </Pressable>
  );
});
