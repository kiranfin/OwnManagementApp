import { useEffect, useState } from "react";
import { View } from "react-native";
import { useWatchBadges } from "../../hooks/useWatchBadges";
import { WatchEpisode, WatchItem, WatchSeason, WatchStatus } from "../../types";
import { formatDate, getProgress, mediaLabels, statusOptions } from "../../utils/watchlist";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { IconButton } from "../ui/IconButton";
import { Pencil, Star, X } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { EpisodeForm, SeasonForm } from "./watchForm";
import { WatchCover } from "./WatchCover";
import { WatchLinkPanel } from "./WatchLinkPanel";
import { WatchSyncPanel } from "./WatchSyncPanel";
import { AddSeasonForm, SeasonCard } from "./WatchSeasons";

type DetailTab = "GENERAL" | "SEASONS";

type WatchDetailSheetProps = {
  busy: boolean;
  item: WatchItem | null;
  /** True while a link request runs. */
  linking: boolean;
  onAddEpisode: (season: WatchSeason, form: EpisodeForm) => void;
  onAddSeason: (item: WatchItem, form: SeasonForm) => void;
  onChangeStatus: (item: WatchItem, status: WatchStatus) => void;
  onClose: () => void;
  onDelete: (item: WatchItem) => void;
  onEdit: (item: WatchItem) => void;
  /** `onLinked` closes the search once the backend linked the entry. */
  onLink: (item: WatchItem, externalId: string, onLinked: () => void) => void;
  onRemoveEpisode: (episode: WatchEpisode) => void;
  onRemoveSeason: (season: WatchSeason) => void;
  onSetAutoSync: (item: WatchItem, autoSync: boolean) => void;
  onSetWatched: (episode: WatchEpisode, watched: boolean) => void;
  onSyncNow: (item: WatchItem) => void;
  syncing: boolean;
};

/** Detail of an entry: header with cover, status chips, sync block and the tabs Allgemein and Staffeln (not for films). The link search replaces the content. */
export function WatchDetailSheet({
  busy,
  item,
  linking,
  onAddEpisode,
  onAddSeason,
  onChangeStatus,
  onClose,
  onDelete,
  onEdit,
  onLink,
  onRemoveEpisode,
  onRemoveSeason,
  onSetAutoSync,
  onSetWatched,
  onSyncNow,
  syncing
}: WatchDetailSheetProps) {
  const badges = useWatchBadges();
  const [tab, setTab] = useState<DetailTab>("GENERAL");
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setTab("GENERAL");
    setSearching(false);
  }, [item?.id, item?.mediaType]);

  if (!item) return null;

  if (searching) {
    return (
      <BottomSheet onClose={onClose} visible>
        <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24, paddingHorizontal: 20 }}>
          <WatchLinkPanel item={item} linking={linking} onBack={() => setSearching(false)} onLink={(externalId) => onLink(item, externalId, () => setSearching(false))} />
        </BottomSheetScrollView>
      </BottomSheet>
    );
  }

  const showSeasons = item.mediaType !== "MOVIE";
  const progress = getProgress(item);
  const genres = item.genres?.join(", ");

  return (
    <BottomSheet onClose={onClose} visible>
      <BottomSheetScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24, paddingHorizontal: 20 }}>
        <View className="flex-row items-start gap-3.5">
          <WatchCover item={item} size="detail" />
          <View className="min-w-0 flex-1 gap-0.5">
            <Text tone="muted" variant="caption">
              {mediaLabels[item.mediaType]}
            </Text>
            <Text variant="h3">{item.title}</Text>
            {genres ? (
              <Text tone="muted" variant="bodyS">
                {genres}
              </Text>
            ) : null}
            {item.rating ? (
              <View className="mt-2 flex-row items-center gap-1">
                <Star color={badges.rating(item.rating).text} fill={badges.rating(item.rating).text} size={16} />
                <Text variant="labelS">{`${item.rating} von 10`}</Text>
              </View>
            ) : null}
          </View>
          <IconButton accessibilityLabel="Schließen" icon={X} onPress={onClose} tone="sunken" />
        </View>

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Status
          </Text>
          <ChipRow>
            {statusOptions.map((option) => (
              <Chip active={item.status === option.value} key={option.value} label={option.label} onPress={() => item.status !== option.value && onChangeStatus(item, option.value)} />
            ))}
          </ChipRow>
        </View>

        {showSeasons ? (
          <Segmented
            onChange={setTab}
            options={[
              { label: "Allgemein", value: "GENERAL" },
              { label: "Staffeln", value: "SEASONS" }
            ]}
            value={tab}
          />
        ) : null}

        {tab === "GENERAL" || !showSeasons ? (
          <>
            <ListGroup>
              <ListRow title="Erscheinungsdatum" value={formatDate(item.releaseDate) || "Ohne Datum"} />
              {item.platform ? <ListRow title="Plattform" value={item.platform} /> : null}
              {showSeasons ? <ListRow title="Folgen" value={`${progress.watched} von ${progress.total}`} /> : null}
            </ListGroup>
            <WatchSyncPanel
              item={item}
              onSetAutoSync={(autoSync) => onSetAutoSync(item, autoSync)}
              onStartLink={() => setSearching(true)}
              onSyncNow={() => onSyncNow(item)}
              syncing={syncing}
            />
            {item.notes ? (
              <Text tone="soft" variant="body">
                {item.notes}
              </Text>
            ) : null}
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Button block icon={Pencil} onPress={() => onEdit(item)} variant="secondary">
                  Bearbeiten
                </Button>
              </View>
              <Button disabled={busy} onPress={() => onDelete(item)} variant="danger-soft">
                Löschen
              </Button>
            </View>
          </>
        ) : (
          <>
            {item.seasons.length ? (
              item.seasons.map((season) => (
                <SeasonCard busy={busy} key={season.id} onAddEpisode={onAddEpisode} onRemoveEpisode={onRemoveEpisode} onRemoveSeason={onRemoveSeason} onSetWatched={onSetWatched} season={season} />
              ))
            ) : (
              <Text tone="muted" variant="bodyS">
                Noch keine Staffeln angelegt.
              </Text>
            )}
            <AddSeasonForm busy={busy} onSubmit={(form) => onAddSeason(item, form)} />
          </>
        )}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
