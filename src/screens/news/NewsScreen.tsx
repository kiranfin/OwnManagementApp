import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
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
import { useNewsSettingsStore } from "../../store/news.store";
import { useTokens } from "../../theme/useTokens";
import { NewsItem } from "../../types";
import { formatNewsAge, NEWS_FEEDS, openNewsItem, storyItems } from "../../utils/news";
import { formatClock } from "../../utils/todoDates";

/** The backend usually answers from its cache in a few ms. The spinner stays at least this long so it does not flicker. */
const MIN_REFRESH_MS = 600;

type NewsNavigation = Parameters<typeof openNewsItem>[0] & {
  goBack(): void;
  navigate(route: string, params?: { feed: string; startId: string }): void;
};

/** News: feed chips, an Eilmeldung card and the story cards that fill the page. */
export function NewsScreen({ navigation }: { navigation?: NewsNavigation }) {
  const tokens = useTokens();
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
  const openStory = (item: NewsItem) => navigation?.navigate("NewsStories", { feed, startId: item.id });

  return (
    <SafeArea className="flex-1 bg-paper">
      <ScrollView
        contentContainerClassName="grow gap-4 p-4 pb-2"
        refreshControl={<RefreshControl colors={[tokens.accent]} onRefresh={() => void refresh()} refreshing={pullRefreshing} tintColor={tokens.accentText} />}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          actions={<IconButton accessibilityLabel="Aktualisieren" active={news.isFetching} disabled={news.isFetching} icon={RefreshCw} onPress={() => void news.refetch()} />}
          onBack={() => navigation?.goBack()}
          subtitle={news.data ? `tagesschau, Stand ${formatClock(news.data.fetchedAt)}` : "tagesschau"}
          title="News"
        />

        <ScrollView className="grow-0 -mx-4" contentContainerClassName="gap-2 px-4" horizontal showsHorizontalScrollIndicator={false}>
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
