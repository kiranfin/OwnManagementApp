import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { NewsBreakingCard } from "../../components/news/NewsItems";
import { NewsStoryRow } from "../../components/news/NewsStories";
import { SafeArea } from "../../components/ui/SafeArea";
import { Chip } from "../../components/ui/Chip";
import { IconButton } from "../../components/ui/IconButton";
import { Newspaper, RefreshCw } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useNewsFeed } from "../../hooks/useNews";
import { usePullRefreshControl } from "../../hooks/usePullRefreshControl";
import { useNewsSettingsStore } from "../../store/news.store";
import { NewsItem } from "../../types";
import { formatNewsAge, NEWS_FEEDS, openNewsItem, storyItems } from "../../utils/news";
import { formatClock } from "../../utils/todoDates";

type NewsNavigation = Parameters<typeof openNewsItem>[0] & {
  goBack(): void;
  navigate(route: string, params?: { feed: string; startId: string }): void;
};

/** News: feed chips, an Eilmeldung card and the story cards that fill the page. */
export function NewsScreen({ navigation }: { navigation?: NewsNavigation }) {
  const feed = useNewsSettingsStore((state) => state.feed);
  const setFeed = useNewsSettingsStore((state) => state.setFeed);
  const news = useNewsFeed(feed);
  const [rowHeight, setRowHeight] = useState(0);

  const refreshControl = usePullRefreshControl(() => news.refetch());

  const now = new Date();
  const items = news.data?.items ?? [];
  // Eilmeldungen get their own red card, but only in the top feed. In a ressort they are a normal story.
  const breaking = feed === "top" ? items.filter((item) => item.breaking) : [];
  const stories = storyItems(feed, items);
  const openStory = (item: NewsItem) => navigation?.navigate("NewsStories", { feed, startId: item.id });

  return (
    <SafeArea className="flex-1 bg-paper">
      <ScrollView
        contentContainerClassName="grow gap-4 p-4 pb-2"
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          actions={<IconButton accessibilityLabel="Aktualisieren" active={news.isFetching} disabled={news.isFetching} icon={RefreshCw} onPress={() => void news.refetch()} />}
          onBack={() => navigation?.goBack()}
          subtitle={news.data ? `tagesschau, Stand ${formatClock(news.data.fetchedAt)}` : "tagesschau"}
          title="News"
        />

        {/* A scroll view grows by itself and the web build ignores the class against it, the style stops it on both. */}
        <ScrollView className="-mx-4" contentContainerClassName="gap-2 px-4" horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={styles.chips}>
          {NEWS_FEEDS.map((item) => (
            <Chip active={feed === item.id} key={item.id} label={item.label} onPress={() => setFeed(item.id)} />
          ))}
        </ScrollView>

        {news.isLoading ? (
          <SkeletonRows count={5} />
        ) : news.isError ? (
          <StateView actionLabel="Erneut versuchen" message={news.error.message} onAction={() => news.refetch()} title="Nachrichten konnten nicht geladen werden" />
        ) : !items.length ? (
          <StateView icon={Newspaper} message="Zieh nach unten, um es nochmal zu versuchen." title="Gerade keine Meldungen" />
        ) : (
          <>
            {breaking.map((item) => (
              <NewsBreakingCard age={formatNewsAge(item.publishedAt, now)} item={item} key={item.id} onPress={() => openNewsItem(navigation, item)} />
            ))}

            {stories.length ? (
              // Takes all the space between the chips and the footer, the cards grow to that height. On a small screen they stay big enough and the page scrolls a little.
              <View className="min-h-[360px] flex-1" onLayout={(event) => setRowHeight(Math.floor(event.nativeEvent.layout.height))}>
                {rowHeight ? <NewsStoryRow height={rowHeight} items={stories} onOpen={openStory} /> : null}
              </View>
            ) : null}

            <Text className="mx-1" tone="muted" variant="caption">
              Quelle: tagesschau.de, alle 15 Minuten aktualisiert
            </Text>
          </>
        )}
      </ScrollView>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  chips: { flexGrow: 0 }
});
