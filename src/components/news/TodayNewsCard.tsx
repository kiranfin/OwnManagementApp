import { Pressable, View } from "react-native";
import { useNewsFeed } from "../../hooks/useNews";
import { useTokens } from "../../theme/useTokens";
import { NewsItem } from "../../types";
import { storyItems } from "../../utils/news";
import { ChevronRight } from "../ui/icons";
import { Text } from "../ui/Text";
import { NewsStoryRow } from "./NewsStories";

/** Stories on Heute. The story screen gets the same limit, so the card index is the story index. */
export const TODAY_STORY_LIMIT = 10;

/**
 * Top stories on Heute as a row of small cards. A card opens the story screen (onOpenStory), an Eilmeldung opens
 * its article (onOpenItem), the header opens the News module (onPress).
 * Renders nothing while loading or when the request fails.
 */
export function TodayNewsCard({
  onOpenItem,
  onOpenStory,
  onPress
}: {
  onOpenItem: (item: NewsItem) => void;
  onOpenStory: (item: NewsItem) => void;
  onPress: () => void;
}) {
  const tokens = useTokens();
  const news = useNewsFeed("top");
  const items = news.data?.items ?? [];
  const breaking = items.find((item) => item.breaking) ?? null;
  const stories = storyItems("top", items, TODAY_STORY_LIMIT);

  if (!news.data || !items.length) return null;

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between px-1">
        <Text variant="h5">Nachrichten</Text>
        <Pressable accessibilityRole="link" className="flex-row items-center gap-0.5" hitSlop={10} onPress={onPress}>
          <Text tone="accent" variant="labelS">
            Alle
          </Text>
          <ChevronRight color={tokens.accentText} size={16} />
        </Pressable>
      </View>

      {breaking ? (
        <Pressable
          accessibilityLabel={`Eilmeldung: ${breaking.title}`}
          accessibilityRole="link"
          className="flex-row items-start gap-2 rounded-sm bg-danger-soft px-3 py-2.5 active:opacity-70"
          onPress={() => onOpenItem(breaking)}
        >
          <View className="mt-px h-5 justify-center rounded-full bg-danger px-2">
            <Text className="text-on-danger" variant="caption">
              EIL
            </Text>
          </View>
          <Text className="flex-1" numberOfLines={2} variant="labelS">
            {breaking.title}
          </Text>
        </Pressable>
      ) : null}

      {stories.length ? <NewsStoryRow items={stories} onOpen={onOpenStory} size="small" /> : null}
    </View>
  );
}
