import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNewsFeed } from "../../hooks/useNews";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { NewsItem } from "../../types";
import { storyItems } from "../../utils/news";
import { ChevronRight } from "../ui/icons";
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
  const colors = useThemeColors();
  const news = useNewsFeed("top");
  const items = news.data?.items ?? [];
  const breaking = items.find((item) => item.breaking) ?? null;
  const stories = storyItems("top", items, TODAY_STORY_LIMIT);

  if (!news.data || !items.length) return null;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Nachrichten</Text>
        <Pressable accessibilityRole="link" hitSlop={10} onPress={onPress} style={styles.action}>
          <Text style={[styles.actionText, { color: colors.accentText }]}>Alle</Text>
          <ChevronRight color={colors.accentText} size={16} />
        </Pressable>
      </View>

      {breaking ? (
        <Pressable
          accessibilityLabel={`Eilmeldung: ${breaking.title}`}
          accessibilityRole="link"
          onPress={() => onOpenItem(breaking)}
          style={({ pressed }) => [styles.breaking, { backgroundColor: colors.dangerSoft }, pressed && styles.pressed]}
        >
          <Text style={[styles.eil, { backgroundColor: colors.danger }]}>EIL</Text>
          <Text numberOfLines={2} style={[styles.breakingTitle, { color: colors.text }]}>
            {breaking.title}
          </Text>
        </Pressable>
      ) : null}

      {stories.length ? <NewsStoryRow items={stories} onOpen={onOpenStory} size="small" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    flexDirection: "row",
    gap: 2
  },
  actionText: {
    ...typography.meta,
    fontWeight: "600"
  },
  breaking: {
    alignItems: "flex-start",
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10
  },
  breakingTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 19
  },
  eil: {
    borderRadius: radius.full,
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.6,
    marginTop: 1,
    overflow: "hidden",
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  pressed: {
    opacity: 0.7
  },
  section: {
    gap: spacing.md
  },
  title: {
    ...typography.section
  }
});
