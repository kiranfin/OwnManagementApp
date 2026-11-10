import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { NewsItem } from "../../types";
import { Card } from "../ui/Card";
import { NewsImage } from "./NewsImage";

/** Red card for an Eilmeldung, shown above everything else in the top feed. */
export function NewsBreakingCard({ age, item, onPress }: { age: string | null; item: NewsItem; onPress: () => void }) {
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityHint="Öffnet den Artikel"
      accessibilityLabel={`Eilmeldung: ${item.title}`}
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [styles.breaking, { backgroundColor: colors.dangerSoft }, pressed && styles.pressed]}
    >
      <View style={styles.breakingTop}>
        <Text style={[styles.eil, { backgroundColor: colors.danger }]}>EIL</Text>
        {age ? <Text style={[styles.breakingAge, { color: colors.dangerText }]}>{age}</Text> : null}
      </View>
      <Text style={[styles.breakingTitle, { color: colors.text }]}>{item.title}</Text>
    </Pressable>
  );
}

/** First item of a feed: large 16:9 image, title and up to three lines of summary. */
export function NewsHero({ item, meta, onPress }: { item: NewsItem; meta: string | null; onPress: () => void }) {
  const colors = useThemeColors();

  return (
    <Card onPress={onPress} style={styles.hero}>
      <NewsImage iconSize={32} style={styles.heroImage} uri={item.wideImageUrl ?? item.imageUrl} />
      <View style={styles.heroBody}>
        {item.topline ? <Text style={[styles.topline, { color: colors.accentText }]}>{item.topline}</Text> : null}
        <Text style={[styles.heroTitle, { color: colors.text }]}>{item.title}</Text>
        {item.summary ? (
          <Text numberOfLines={3} style={[styles.heroSummary, { color: colors.textSoft }]}>
            {item.summary}
          </Text>
        ) : null}
        {meta ? <Text style={[styles.meta, styles.heroMeta, { color: colors.muted }]}>{meta}</Text> : null}
      </View>
    </Card>
  );
}

/** Compact headline row with the thumbnail on the right. Rows sit in one list card, `first` drops the divider. */
export function NewsRow({ first, item, meta, onPress }: { first: boolean; item: NewsItem; meta: string | null; onPress: () => void }) {
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !first && { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
        pressed && styles.pressed
      ]}
    >
      <View style={styles.rowText}>
        {item.topline ? (
          <Text numberOfLines={1} style={[styles.topline, { color: colors.accentText }]}>
            {item.topline}
          </Text>
        ) : null}
        <Text numberOfLines={3} style={[styles.rowTitle, { color: colors.text }]}>
          {item.title}
        </Text>
        {item.summary ? (
          <Text numberOfLines={2} style={[styles.rowSummary, { color: colors.muted }]}>
            {item.summary}
          </Text>
        ) : null}
        {meta ? <Text style={[styles.meta, styles.rowMeta, { color: colors.muted }]}>{meta}</Text> : null}
      </View>
      <NewsImage style={styles.thumb} uri={item.imageUrl} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  breaking: {
    borderRadius: radius.lg,
    gap: 6,
    padding: 14
  },
  breakingAge: {
    fontSize: 12,
    fontWeight: "600"
  },
  breakingTitle: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 21
  },
  breakingTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  eil: {
    borderRadius: radius.full,
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    overflow: "hidden",
    paddingHorizontal: 9,
    paddingVertical: 3
  },
  hero: {
    gap: 0,
    overflow: "hidden",
    padding: 0
  },
  heroBody: {
    gap: spacing.xs,
    paddingBottom: 14,
    paddingHorizontal: 14,
    paddingTop: spacing.md
  },
  heroImage: {
    aspectRatio: 16 / 9,
    width: "100%"
  },
  heroMeta: {
    marginTop: 6
  },
  heroSummary: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    marginTop: 2
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 23
  },
  meta: {
    fontSize: 12,
    fontWeight: "500"
  },
  pressed: {
    opacity: 0.7
  },
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: 14
  },
  rowMeta: {
    marginTop: spacing.xs
  },
  rowSummary: {
    ...typography.meta
  },
  rowText: {
    flex: 1,
    gap: 3,
    minWidth: 0
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 20
  },
  thumb: {
    borderRadius: radius.sm,
    height: 76,
    marginTop: 2,
    width: 76
  },
  topline: {
    fontSize: 12,
    fontWeight: "600"
  }
});
