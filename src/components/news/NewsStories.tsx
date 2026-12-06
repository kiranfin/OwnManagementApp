import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useNewsViewedStore } from "../../store/news.store";
import { useThemeColors } from "../../store/theme.store";
import { overlay, radius, spacing } from "../../theme/tokens";
import { NewsItem } from "../../types";
import { formatNewsAge, ressortLabel, storyImage } from "../../utils/news";
import { NewsImage } from "./NewsImage";
import { fonts } from "../../theme/fonts";

// Text sits on photos, so these stay the same in light and dark mode.
const SCRIM = overlay.photoBand;
const PILL = overlay.scrim;
const ON_PHOTO = overlay.onFill;
const RING = 2.5;

type StorySize = "large" | "small";

/** Card width as a share of the screen width, height as a multiple of the width. */
const SIZES: Record<StorySize, { height: number; width: number }> = {
  large: { height: 1.7, width: 0.7 },
  small: { height: 1.45, width: 0.42 }
};

/** One story card: portrait photo, title on a dark band. A ring in the accent color marks stories not opened yet. */
function NewsStoryCard({
  height,
  item,
  now,
  onPress,
  size,
  viewed,
  width
}: {
  height: number;
  item: NewsItem;
  now: Date;
  onPress: () => void;
  size: StorySize;
  viewed: boolean;
  width: number;
}) {
  const colors = useThemeColors();
  const large = size === "large";
  const age = formatNewsAge(item.publishedAt, now);
  const label = item.topline ?? ressortLabel(item.ressort);

  return (
    <Pressable
      accessibilityHint="Öffnet die Story"
      accessibilityLabel={item.title}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { borderColor: viewed ? colors.border : colors.primary, height, width },
        pressed && styles.pressed
      ]}
    >
      <View style={[styles.cardInner, viewed && styles.viewed]}>
        {/* Accent fill behind the photo, so the white text stays readable when a story has no image. */}
        <NewsImage iconSize={large ? 32 : 24} style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary }]} uri={storyImage(item)} />
        {age ? (
          <View style={[styles.agePill, { backgroundColor: PILL }]}>
            <Text style={styles.ageText}>{age}</Text>
          </View>
        ) : null}
        <View style={[styles.band, { backgroundColor: SCRIM }, !large && styles.bandSmall]}>
          {label ? (
            <Text numberOfLines={1} style={[styles.label, !large && styles.labelSmall]}>
              {label}
            </Text>
          ) : null}
          <Text numberOfLines={large ? 4 : 3} style={[styles.title, !large && styles.titleSmall]}>
            {item.title}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

/**
 * Horizontal row of story cards that snap one by one. A tap hands the item to onOpen,
 * the caller opens the story screen. The row bleeds to the screen edges, so put it inside a 16px padded screen.
 */
export function NewsStoryRow({
  height: fixedHeight,
  items,
  onOpen,
  size = "large"
}: {
  /** Card height. Without it the height follows the width. The News screen passes the free space, so the cards fill the page. */
  height?: number;
  items: NewsItem[];
  onOpen: (item: NewsItem) => void;
  size?: StorySize;
}) {
  const { width: screenWidth } = useWindowDimensions();
  const viewed = useNewsViewedStore((state) => state.viewed);
  const now = new Date();

  const width = Math.round(screenWidth * SIZES[size].width);
  const height = Math.round(fixedHeight ?? width * SIZES[size].height);

  return (
    <FlatList
      contentContainerStyle={styles.row}
      data={items}
      decelerationRate="fast"
      horizontal
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <NewsStoryCard
          height={height}
          item={item}
          now={now}
          onPress={() => onOpen(item)}
          size={size}
          viewed={Boolean(viewed[item.id])}
          width={width}
        />
      )}
      showsHorizontalScrollIndicator={false}
      snapToAlignment="start"
      snapToInterval={width + spacing.sm}
      style={styles.bleed}
    />
  );
}

const styles = StyleSheet.create({
  agePill: {
    borderRadius: radius.full,
    left: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    position: "absolute",
    top: spacing.sm
  },
  ageText: {
    color: ON_PHOTO,
    fontSize: 11,
    fontFamily: fonts.semibold
  },
  band: {
    bottom: 0,
    gap: 3,
    left: 0,
    padding: spacing.md,
    position: "absolute",
    right: 0
  },
  bandSmall: {
    padding: 10
  },
  bleed: {
    flexGrow: 0,
    marginHorizontal: -spacing.lg
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: RING,
    overflow: "hidden"
  },
  cardInner: {
    flex: 1
  },
  label: {
    color: ON_PHOTO,
    fontSize: 12,
    fontFamily: fonts.semibold,
    opacity: 0.8
  },
  labelSmall: {
    fontSize: 11
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }]
  },
  row: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg
  },
  title: {
    color: ON_PHOTO,
    fontSize: 16,
    fontFamily: fonts.bold,
    lineHeight: 21
  },
  titleSmall: {
    fontSize: 13,
    lineHeight: 17
  },
  viewed: {
    opacity: 0.6
  }
});
