import { useWatchBadges } from "../../hooks/useWatchBadges";
import { memo, useEffect, useState } from "react";
import { Image, ImageStyle, StyleProp, StyleSheet, View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { MediaType, WatchItem } from "../../types";
import { coverSource } from "../../utils/watchCover";
import { mediaLabels } from "../../utils/watchlist";
import { Clapperboard, LucideIcon, Sparkles, TvMinimalPlay } from "../ui/icons";

export const mediaIcons: Record<MediaType, LucideIcon> = {
  ANIME: Sparkles,
  MOVIE: Clapperboard,
  SERIES: TvMinimalPlay
};

export function CoverImage({ coverUrl, onError, style, uri }: { coverUrl: string; onError?: () => void; style: StyleProp<ImageStyle>; uri?: string }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";

  // "resize" makes Android decode the image at the size it is shown, instead of the full poster resolution.
  return <Image onError={onError} resizeMethod="resize" resizeMode="cover" source={uri ? { uri } : coverSource(coverUrl, token)} style={style} />;
}

/** Cover thumbnail of an entry, or the type icon when there is no cover or it cannot be loaded. */
export const ItemTile = memo(function ItemTile({ item }: { item: WatchItem }) {
  const colors = useThemeColors();
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [item.coverUrl]);

  if (!item.coverUrl || failed) return <MediaTile mediaType={item.mediaType} />;

  return <CoverImage coverUrl={item.coverUrl} onError={() => setFailed(true)} style={[styles.coverThumb, { backgroundColor: colors.input }]} />;
});

/** Large cover for the grid view, or a tinted placeholder with the type icon when there is no cover or it cannot be loaded. */
export const ItemCover = memo(function ItemCover({ item }: { item: WatchItem }) {
  const colors = useThemeColors();
  const badges = useWatchBadges();
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [item.coverUrl]);

  if (!item.coverUrl || failed) {
    const mediaColors = badges.media[item.mediaType];
    const Icon = mediaIcons[item.mediaType];

    return (
      <View accessibilityLabel={mediaLabels[item.mediaType]} style={[styles.gridCover, styles.gridPlaceholder, { backgroundColor: mediaColors.background }]}>
        <Icon color={mediaColors.text} size={30} strokeWidth={2} />
      </View>
    );
  }

  return <CoverImage coverUrl={item.coverUrl} onError={() => setFailed(true)} style={[styles.gridCover, { backgroundColor: colors.input }]} />;
});

export function MediaTile({ mediaType }: { mediaType: MediaType }) {
  const badges = useWatchBadges();
  const mediaColors = badges.media[mediaType];
  const Icon = mediaIcons[mediaType];

  return (
    <View accessibilityLabel={mediaLabels[mediaType]} style={[styles.mediaTile, { backgroundColor: mediaColors.background }]}>
      <Icon color={mediaColors.text} size={19} strokeWidth={2.1} />
    </View>
  );
}

const styles = StyleSheet.create({
  coverThumb: {
    borderRadius: 8,
    height: 54,
    width: 38
  },
  gridCover: {
    aspectRatio: 2 / 3,
    borderRadius: 12,
    width: "100%"
  },
  gridPlaceholder: {
    alignItems: "center",
    justifyContent: "center"
  },
  mediaTile: {
    alignItems: "center",
    borderRadius: 11,
    height: 36,
    justifyContent: "center",
    width: 36
  }
});
