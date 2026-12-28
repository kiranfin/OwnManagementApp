import { memo, useEffect, useState } from "react";
import { View } from "react-native";
import { useWatchBadges } from "../../hooks/useWatchBadges";
import { useAuthStore } from "../../store/auth.store";
import { MediaType, WatchItem } from "../../types";
import { coverSource } from "../../utils/watchCover";
import { mediaLabels } from "../../utils/watchlist";
import { AuthedImage } from "../ui/AuthedImage";
import { Clapperboard, LucideIcon, Sparkles, TvMinimalPlay } from "../ui/icons";

const mediaIcons: Record<MediaType, LucideIcon> = {
  ANIME: Sparkles,
  MOVIE: Clapperboard,
  SERIES: TvMinimalPlay
};

type CoverSize = "card" | "detail" | "grid" | "thumb";

const sizeClasses: Record<CoverSize, string> = {
  card: "h-[84px] w-full rounded-sm",
  detail: "h-[104px] w-[72px] rounded-sm",
  grid: "aspect-[2/3] w-full rounded-sm",
  thumb: "h-14 w-10 rounded-xs"
};

const iconSizes: Record<CoverSize, number> = { card: 26, detail: 30, grid: 30, thumb: 18 };

/** Cover image from a link or the backend, decoded at the shown size so long lists stay light. */
export function CoverImage({ blurRadius, className, coverUrl, onError, uri }: { blurRadius?: number; className: string; coverUrl: string; onError?: () => void; uri?: string }) {
  const token = useAuthStore((state) => state.accessToken) ?? "";

  return <AuthedImage blurRadius={blurRadius} className={className} onError={onError} resizeMethod="resize" resizeMode="cover" source={uri ? { uri } : coverSource(coverUrl, token)} />;
}

/** Cover of an entry, or a tinted tile with the type icon when there is no cover or it cannot be loaded. */
export const WatchCover = memo(function WatchCover({ item, size }: { item: Pick<WatchItem, "coverUrl" | "mediaType">; size: CoverSize }) {
  const badges = useWatchBadges();
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [item.coverUrl]);

  if (!item.coverUrl || failed) {
    const colors = badges.media[item.mediaType];
    const Icon = mediaIcons[item.mediaType];

    return (
      <View accessibilityLabel={mediaLabels[item.mediaType]} className={`items-center justify-center ${sizeClasses[size]}`} style={{ backgroundColor: colors.background }}>
        <Icon color={colors.text} size={iconSizes[size]} strokeWidth={2} />
      </View>
    );
  }

  return <CoverImage className={`bg-surface-sunken ${sizeClasses[size]}`} coverUrl={item.coverUrl} onError={() => setFailed(true)} />;
});
