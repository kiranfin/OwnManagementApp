import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNewsFeed } from "../../hooks/useNews";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { NewsItem } from "../../types";
import { formatClock } from "../../utils/todoDates";
import { Card } from "../ui/Card";
import { ChevronRight } from "../ui/icons";

const HEADLINES = 3;

/**
 * Top headlines on Heute. A headline opens the article (onOpenItem), the rest of the card opens the News module.
 * Renders nothing while loading or when the request fails.
 */
export function TodayNewsCard({ onOpenItem, onPress }: { onOpenItem: (item: NewsItem) => void; onPress: () => void }) {
  const colors = useThemeColors();
  const news = useNewsFeed("top");
  const items = news.data?.items ?? [];
  const breaking = items.find((item) => item.breaking) ?? null;
  const headlines = items.filter((item) => !item.breaking).slice(0, HEADLINES);

  if (!news.data || !items.length) return null;

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Nachrichten</Text>
        <Text style={[styles.source, { color: colors.muted }]}>tagesschau</Text>
        <ChevronRight color={colors.muted} size={18} />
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

      <View>
        {headlines.map((item, index) => (
          <Pressable
            accessibilityRole="link"
            key={item.id}
            onPress={() => onOpenItem(item)}
            style={({ pressed }) => [
              styles.headline,
              index > 0 && { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
              pressed && styles.pressed
            ]}
          >
            {item.topline ? (
              <Text numberOfLines={1} style={[styles.topline, { color: colors.accentText }]}>
                {item.topline}
              </Text>
            ) : null}
            <Text numberOfLines={2} style={[styles.headlineTitle, { color: colors.text }]}>
              {item.title}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.footer, { borderColor: colors.border, color: colors.muted }]}>
        {`Stand ${formatClock(news.data.fetchedAt)} · alle Meldungen ansehen`}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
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
  card: {
    gap: spacing.sm,
    padding: 14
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
  footer: {
    ...typography.meta,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  headline: {
    gap: 2,
    paddingVertical: spacing.sm
  },
  headlineTitle: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 19
  },
  pressed: {
    opacity: 0.7
  },
  source: {
    ...typography.meta
  },
  title: {
    ...typography.section,
    flex: 1
  },
  topline: {
    fontSize: 12,
    fontWeight: "600"
  }
});
