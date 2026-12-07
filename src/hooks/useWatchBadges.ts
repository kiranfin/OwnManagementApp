import { useMemo } from "react";
import { MediaType, WatchStatus } from "../types";
import { useTokens } from "../theme/useTokens";
import { BadgeColors } from "../utils/watchlist";

const LOW_RATING_MAX = 4;
const MID_RATING_MAX = 6;

type WatchBadges = {
  media: Record<MediaType, BadgeColors>;
  rating: (rating: number | null) => BadgeColors;
  status: Record<WatchStatus, BadgeColors>;
};

/** Badge colors of the Watchlist (media type, status, rating), taken from the tag tokens of the active theme. */
export function useWatchBadges(): WatchBadges {
  const t = useTokens();

  return useMemo(() => {
    const red = { background: t.tagRed, text: t.tagRedText };
    const green = { background: t.tagGreen, text: t.tagGreenText };
    const amber = { background: t.tagAmber, text: t.tagAmberText };
    const blue = { background: t.tagBlue, text: t.tagBlueText };
    const plum = { background: t.tagPlum, text: t.tagPlumText };
    const stone = { background: t.tagStone, text: t.tagStoneText };

    return {
      media: { ANIME: red, MOVIE: green, SERIES: amber },
      rating: (rating) => {
        if (!rating) return stone;
        if (rating <= LOW_RATING_MAX) return red;
        return rating <= MID_RATING_MAX ? amber : green;
      },
      status: { COMPLETED: green, DROPPED: red, PAUSED: amber, PLANNED: plum, WATCHING: blue }
    };
  }, [t]);
}
