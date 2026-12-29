import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { DesktopArticle } from "../../components/news/desktop/DesktopArticle";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Newspaper, RefreshCw } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { Screen } from "../../components/layout/Screen";
import { useNewsFeed } from "../../hooks/useNews";
import { useNewsSettingsStore } from "../../store/news.store";
import { formatNewsAge, NEWS_FEEDS, newsFeedLabel, ressortLabel } from "../../utils/news";
import { formatClock } from "../../utils/todoDates";

/** News in the Windows app: the headlines on the left, the picked article to read beside them. */
export function NewsScreen() {
  const feed = useNewsSettingsStore((state) => state.feed);
  const setFeed = useNewsSettingsStore((state) => state.setFeed);
  const news = useNewsFeed(feed);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const now = new Date();
  const items = news.data?.items ?? [];
  const index = Math.max(0, items.findIndex((item) => item.id === pickedId));
  const picked = items[index] ?? null;
  const step = (by: number) => setPickedId(items[index + by]?.id ?? picked?.id ?? null);

  return (
    <Screen columnWidth="100%" inset={false} onRefresh={() => news.refetch()} scroll={false}>
      <View className="flex-1 flex-row">
        <View className="w-[340px] gap-3 border-r border-line pt-5">
          <View className="flex-row items-center gap-2 pl-5 pr-3">
            <Text accessibilityRole="header" variant="h2">
              News
            </Text>
            <Text className="min-w-0 flex-1 pt-1.5" numberOfLines={1} tone="muted" variant="bodyS">
              {news.data ? `Stand ${formatClock(news.data.fetchedAt)}` : ""}
            </Text>
            <IconButton accessibilityLabel="Aktualisieren" active={news.isFetching} icon={RefreshCw} onPress={() => void news.refetch()} size={17} tone="plain" />
          </View>
          <View className="px-4">
            <ChipRow>
              {NEWS_FEEDS.map((item) => (
                <Chip active={feed === item.id} key={item.id} label={item.label} onPress={() => setFeed(item.id)} />
              ))}
            </ChipRow>
          </View>
          <ScrollView className="flex-1" contentContainerClassName="gap-0.5 px-2 pb-3">
            {news.isLoading ? (
              <SkeletonRows count={6} />
            ) : (
              items.map((item) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: item.id === picked?.id }}
                  className={`w-full gap-1 rounded-sm px-3 py-2.5 active:opacity-70 ${item.id === picked?.id ? "bg-accent-soft" : ""}`}
                  key={item.id}
                  onPress={() => setPickedId(item.id)}
                >
                  <View className="flex-row items-center gap-1.5">
                    <Text tone={item.breaking ? "danger" : "accent"} variant="caption">
                      {item.breaking ? "Eilmeldung" : (ressortLabel(item.ressort) ?? newsFeedLabel(feed))}
                    </Text>
                    <Text tone="muted" variant="caption">
                      {formatNewsAge(item.publishedAt, now)}
                    </Text>
                  </View>
                  <Text numberOfLines={3} variant="labelS">
                    {item.title}
                  </Text>
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>

        <View className="min-w-0 flex-1">
          {news.isError && !news.data ? (
            <StateView actionLabel="Erneut versuchen" message={news.error.message} onAction={() => news.refetch()} title="Nachrichten konnten nicht geladen werden" />
          ) : picked ? (
            <DesktopArticle
              item={picked}
              key={picked.id}
              onNext={index < items.length - 1 ? () => step(1) : undefined}
              onPrevious={index > 0 ? () => step(-1) : undefined}
            />
          ) : news.isLoading ? null : (
            <StateView icon={Newspaper} message="Lade die Seite später neu." title="Gerade keine Meldungen" />
          )}
        </View>
      </View>
    </Screen>
  );
}
