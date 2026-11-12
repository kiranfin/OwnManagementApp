import { useEffect, useState } from "react";
import { Image, ImageStyle, StyleProp, StyleSheet, View } from "react-native";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { MediaType, WatchItem } from "../../types";
import { coverSource } from "../../utils/watchCover";
import { mediaBadgeColors, mediaLabels } from "../../utils/watchlist";
import { Clapperboard, LucideIcon, Sparkles, TvMinimalPlay } from "../ui/icons";

export const mediaIcons: Record<MediaType, LucideIcon> = {
  ANIME: Sparkles,
  MOVIE: Clapperboard,
  SERIES: TvMinimalPlay
};

export function CoverImage({ coverUrl, onError, style, uri }: { coverUrl: string; onError?: () => void; style: StyleProp<ImageStyle>; uri?: string }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";

  return <Image onError={onError} resizeMode="cover" source={uri ? { uri } : coverSource(coverUrl, token)} style={style} />;
}

/** Cover thumbnail of an entry, or the type icon when there is no cover or it cannot be loaded. */
export function ItemTile({ item }: { item: WatchItem }) {
  const colors = useThemeColors();
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [item.coverUrl]);

  if (!item.coverUrl || failed) return <MediaTile mediaType={item.mediaType} />;

  return <CoverImage coverUrl={item.coverUrl} onError={() => setFailed(true)} style={[styles.coverThumb, { backgroundColor: colors.input }]} />;
}

export function MediaTile({ mediaType }: { mediaType: MediaType }) {
  const mediaColors = mediaBadgeColors[mediaType];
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
  mediaTile: {
    alignItems: "center",
    borderRadius: 11,
    height: 36,
    justifyContent: "center",
    width: 36
  }
});
