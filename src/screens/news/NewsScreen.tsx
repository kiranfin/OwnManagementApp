import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { NewsBreakingCard } from "../../components/news/NewsItems";
import { NewsStoryRow } from "../../components/news/NewsStories";
import { Chip } from "../../components/ui/Chip";
import { IconButton } from "../../components/ui/IconButton";
import { RefreshCw } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { useNewsFeed } from "../../hooks/useNews";
import { useNewsSettingsStore } from "../../store/news.store";
import { useThemeColors } from "../../store/theme.store";
import { spacing } from "../../theme/tokens";
import { formatNewsAge, NEWS_FEEDS, openNewsItem, storyItems } from "../../utils/news";
import { formatClock } from "../../utils/todoDates";

/** The backend usually answers from its cache in a few ms. The spinner stays at least this long so it does not flicker. */
const MIN_REFRESH_MS = 600;

export function NewsScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
  const feed = useNewsSettingsStore((state) => state.feed);
  const setFeed = useNewsSettingsStore((state) => state.setFeed);
  const news = useNewsFeed(feed);
  // Only a pull sets this. news.isRefetching would also show the spinner for background refetches.
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const [rowHeight, setRowHeight] = useState(0);

  const refresh = async () => {
    setPullRefreshing(true);
    try {
      await Promise.all([news.refetch(), new Promise((resolve) => setTimeout(resolve, MIN_REFRESH_MS))]);
    } finally {
      setPullRefreshing(false);
    }
  };

  const now = new Date();
  const items = news.data?.items ?? [];
  // Eilmeldungen get their own red card, but only in the top feed. In a ressort they are a normal story.
  const breaking = feed === "top" ? items.filter((item) => item.breaking) : [];
  const stories = storyItems(feed, items);

  return (
    <Screen scroll={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl colors={[colors.primary]} onRefresh={() => void refresh()} refreshing={pullRefreshing} tintColor={colors.accentText} />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          actions={
            <IconButton
              accessibilityLabel="Aktualisieren"
              active={news.isFetching}
              disabled={news.isFetching}
              icon={RefreshCw}
              onPress={() => void news.refetch()}
            />
          }
          onBack={() => navigation?.goBack()}
          subtitle={news.data ? `tagesschau · Stand ${formatClock(news.data.fetchedAt)}` : "tagesschau"}
          title="News"
        />

        <ScrollView contentContainerStyle={styles.chips} horizontal showsHorizontalScrollIndicator={false} style={styles.bleed}>
          {NEWS_FEEDS.map((item) => (
            <Chip active={feed === item.id} key={item.id} label={item.label} onPress={() => setFeed(item.id)} />
          ))}
        </ScrollView>

        {news.isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accentText} size="large" />
          </View>
        ) : news.isError ? (
          <StateView message={news.error.message} title="Nachrichten konnten nicht geladen werden" />
        ) : !items.length ? (
          <StateView message="Zieh nach unten, um es nochmal zu versuchen." title="Gerade keine Meldungen" />
        ) : (
          <>
            {breaking.map((item) => (
              <NewsBreakingCard age={formatNewsAge(item.publishedAt, now)} item={item} key={item.id} onPress={() => openNewsItem(navigation, item)} />
            ))}

            {stories.length ? (
              // Takes all the space between the chips and the footer, the cards grow to that height.
              <View onLayout={(event) => setRowHeight(Math.floor(event.nativeEvent.layout.height))} style={styles.rowArea}>
                {rowHeight ? (
                  <NewsStoryRow
                    height={rowHeight}
                    items={stories}
                    onOpen={(item) => navigation?.navigate("NewsStories", { feed, startId: item.id })}
                  />
                ) : null}
              </View>
            ) : null}

            <Text style={[styles.footer, { color: colors.muted }]}>Quelle: tagesschau.de · alle 15 Minuten aktualisiert</Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bleed: {
    flexGrow: 0,
    marginHorizontal: -spacing.lg
  },
  chips: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg
  },
  content: {
    flexGrow: 1,
    gap: spacing.lg,
    paddingBottom: spacing.sm
  },
  footer: {
    fontSize: 12,
    fontWeight: "500",
    marginHorizontal: 4
  },
  loading: {
    alignItems: "center",
    paddingVertical: 48
  },
  rowArea: {
    flex: 1,
    // On a small screen the cards stay big enough and the page scrolls a little.
    minHeight: 360
  }
});
