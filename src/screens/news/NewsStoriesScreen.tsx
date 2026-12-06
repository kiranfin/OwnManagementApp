import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, Image, PanResponder, Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NewsImage } from "../../components/news/NewsImage";
import { X } from "../../components/ui/icons";
import { useNewsFeed } from "../../hooks/useNews";
import { useNewsViewedStore } from "../../store/news.store";
import { useThemeColors } from "../../store/theme.store";
import { overlay, radius, spacing, touchTarget } from "../../theme/tokens";
import { formatNewsAge, NewsStoriesParams, openNewsItem, ressortLabel, storyImage, storyItems } from "../../utils/news";
import { fonts } from "../../theme/fonts";

// The story is always dark, like a photo viewer, in light and dark mode.
const BLACK = overlay.black;
const SCRIM = overlay.storyScrim;
const SCRIM_SOFT = overlay.storyScrimSoft;
const WHITE = overlay.onFill;
const WHITE_SOFT = overlay.onFillSoft;

/** How far or how fast the user has to swipe down to close. */
const CLOSE_DISTANCE = 110;
const CLOSE_VELOCITY = 0.9;
/** The left part of the screen goes back, the rest goes forward. */
const BACK_SHARE = 0.3;

export function NewsStoriesScreen({ navigation, route }: { navigation?: { goBack(): void; navigate(route: string, params?: object): void }; route: { params: NewsStoriesParams } }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { feed, limit, startId } = route.params;
  const news = useNewsFeed(feed);
  const items = useMemo(() => storyItems(feed, news.data?.items ?? [], limit), [feed, limit, news.data]);
  const markViewed = useNewsViewedStore((state) => state.markViewed);

  const [index, setIndex] = useState(() => Math.max(0, items.findIndex((item) => item.id === startId)));
  const item = items[index] ?? null;

  const drag = useRef(new Animated.Value(0)).current;
  const close = () => navigation?.goBack();
  const closeRef = useRef(close);
  closeRef.current = close;

  // Swipe down closes. The panel only takes over a mostly vertical move, taps still reach the tap zones and the button.
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) => gesture.dy > 12 && gesture.dy > Math.abs(gesture.dx) * 1.5,
      onPanResponderMove: (_event, gesture) => drag.setValue(Math.max(0, gesture.dy)),
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dy > CLOSE_DISTANCE || gesture.vy > CLOSE_VELOCITY) {
          closeRef.current();
          return;
        }
        Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start()
    })
  ).current;

  useEffect(() => {
    if (item) markViewed(item.id);
  }, [item, markViewed]);

  // Load the next photo while the current one is read, so the next tap shows it right away.
  useEffect(() => {
    const next = items[index + 1];
    const uri = next ? storyImage(next) : null;
    if (uri) void Image.prefetch(uri).catch(() => undefined);
  }, [index, items]);

  useEffect(() => {
    // Opened with a feed that has no stories (cache gone, or the feed changed): nothing to show.
    if (!news.isLoading && !item) closeRef.current();
  }, [item, news.isLoading]);

  const next = () => (index < items.length - 1 ? setIndex(index + 1) : close());
  const previous = () => setIndex(Math.max(0, index - 1));

  if (!item) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={WHITE} size="large" />
      </View>
    );
  }

  const age = formatNewsAge(item.publishedAt);
  const label = item.topline ?? ressortLabel(item.ressort);

  return (
    <Animated.View {...pan.panHandlers} style={[styles.screen, { transform: [{ translateY: drag }] }]}>
      <StatusBar barStyle="light-content" />
      <NewsImage iconSize={48} style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary }]} uri={storyImage(item)} />

      {/* Tap zones cover the whole photo. The text above them ignores touches, only the button and close take them. */}
      <View style={styles.zones}>
        <Pressable accessibilityLabel="Zurück" onPress={previous} style={styles.zoneBack} />
        <Pressable accessibilityLabel="Weiter" onPress={next} style={styles.zoneNext} />
      </View>

      <View pointerEvents="box-none" style={[styles.top, { backgroundColor: SCRIM_SOFT, paddingTop: insets.top + spacing.sm }]}>
        <View pointerEvents="none" style={styles.bars}>
          {items.map((story, position) => (
            <View key={story.id} style={[styles.bar, { backgroundColor: position <= index ? WHITE : WHITE_SOFT }]} />
          ))}
        </View>
        <View style={styles.topRow}>
          <Text numberOfLines={1} style={styles.source}>
            {age ? `tagesschau · ${age}` : "tagesschau"}
          </Text>
          <Pressable accessibilityLabel="Schließen" hitSlop={8} onPress={close} style={styles.closeButton}>
            <X color={WHITE} size={20} />
          </Pressable>
        </View>
      </View>

      <View pointerEvents="box-none" style={[styles.bottom, { backgroundColor: SCRIM, paddingBottom: insets.bottom + spacing.lg }]}>
        <View pointerEvents="none" style={styles.texts}>
          {label ? <Text style={styles.label}>{label}</Text> : null}
          <Text style={styles.title}>{item.title}</Text>
          {item.summary ? (
            <Text numberOfLines={3} style={styles.summary}>
              {item.summary}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => openNewsItem(navigation, item)}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>Artikel lesen</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderRadius: 2,
    flex: 1,
    height: 3
  },
  bars: {
    flexDirection: "row",
    gap: 3
  },
  bottom: {
    bottom: 0,
    gap: spacing.lg,
    left: 0,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    position: "absolute",
    right: 0
  },
  button: {
    alignItems: "center",
    backgroundColor: WHITE,
    borderRadius: radius.sm,
    justifyContent: "center",
    minHeight: touchTarget,
    paddingHorizontal: spacing.lg
  },
  buttonText: {
    color: BLACK,
    fontSize: 15,
    fontFamily: fonts.semibold
  },
  closeButton: {
    alignItems: "center",
    height: touchTarget - 8,
    justifyContent: "center",
    width: touchTarget - 8
  },
  label: {
    color: WHITE,
    fontSize: 13,
    fontFamily: fonts.semibold,
    opacity: 0.8
  },
  loading: {
    alignItems: "center",
    backgroundColor: BLACK,
    flex: 1,
    justifyContent: "center"
  },
  pressed: {
    opacity: 0.8
  },
  screen: {
    backgroundColor: BLACK,
    flex: 1
  },
  source: {
    color: WHITE,
    flex: 1,
    fontSize: 13,
    fontFamily: fonts.semibold
  },
  summary: {
    color: WHITE,
    fontSize: 15,
    fontFamily: fonts.medium,
    lineHeight: 21,
    opacity: 0.85
  },
  texts: {
    gap: 6
  },
  title: {
    color: WHITE,
    fontSize: 24,
    fontFamily: fonts.bold,
    lineHeight: 30
  },
  top: {
    gap: spacing.sm,
    left: 0,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
    position: "absolute",
    right: 0,
    top: 0
  },
  topRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  zoneBack: {
    flex: BACK_SHARE
  },
  zoneNext: {
    flex: 1 - BACK_SHARE
  },
  zones: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row"
  }
});
