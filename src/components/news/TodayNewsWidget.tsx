import { Pressable, View } from "react-native";
import { useNewsFeed } from "../../hooks/useNews";
import { NewsItem } from "../../types";
import { TodayWidget, TodayWidgetHeader, TodayWidgetLink, todayWidgetText } from "../today/TodayWidget";
import { Newspaper } from "../ui/icons";
import { Text } from "../ui/Text";
import { NewsImage } from "./NewsImage";

const TONE = "stone";
const MORE_COUNT = 2;
const LEAD_IMAGE_HEIGHT = 168;
const THUMB_SIZE = 56;
/** Radius md of the design system, NewsImage takes a plain style. */
const IMAGE_RADIUS = 16;
const THUMB_RADIUS = 12;

/** The top story: its image across the widget, the topline and the headline below. An Eilmeldung gets the EIL pill. */
function LeadStory({ item, onOpen }: { item: NewsItem; onOpen: () => void }) {
  return (
    <Pressable accessibilityLabel={item.breaking ? `Eilmeldung: ${item.title}` : item.title} accessibilityRole="link" className="gap-2 active:opacity-70" onPress={onOpen}>
      <NewsImage iconSize={28} style={{ borderRadius: IMAGE_RADIUS, height: LEAD_IMAGE_HEIGHT, width: "100%" }} uri={item.imageUrl} />
      <View className="gap-0.5">
        {item.breaking ? (
          <View className="h-5 justify-center self-start rounded-full bg-danger px-2">
            <Text className="text-on-danger" variant="caption">
              EIL
            </Text>
          </View>
        ) : item.topline ? (
          <Text className={todayWidgetText[TONE]} numberOfLines={1} variant="caption">
            {item.topline}
          </Text>
        ) : null}
        <Text numberOfLines={3} variant="h5">
          {item.title}
        </Text>
      </View>
    </Pressable>
  );
}

/** A further headline in one row with a small teaser image. */
function MoreStory({ item, onOpen }: { item: NewsItem; onOpen: () => void }) {
  return (
    <Pressable accessibilityRole="link" className="min-h-11 flex-row items-center gap-3 active:opacity-70" onPress={onOpen}>
      <NewsImage iconSize={18} style={{ borderRadius: THUMB_RADIUS, height: THUMB_SIZE, width: THUMB_SIZE }} uri={item.imageUrl} />
      <Text className="min-w-0 flex-1" numberOfLines={3} variant="labelS">
        {item.title}
      </Text>
    </Pressable>
  );
}

/**
 * Nachrichten on Heute: the top story (an Eilmeldung first) with a big image, then two more headlines
 * with small images. Every entry opens its article. Renders nothing while loading or when the request fails.
 */
export function TodayNewsWidget({ onOpenItem, onShowAll }: { onOpenItem: (item: NewsItem) => void; onShowAll: () => void }) {
  const news = useNewsFeed("top");
  const items = news.data?.items ?? [];
  const lead = items.find((item) => item.breaking) ?? items[0];

  if (!lead) return null;

  const more = items.filter((item) => item.id !== lead.id).slice(0, MORE_COUNT);

  return (
    <TodayWidget tone={TONE}>
      <TodayWidgetHeader icon={Newspaper} right={<TodayWidgetLink label="Alle" onPress={onShowAll} tone={TONE} />} title="Nachrichten" tone={TONE} />
      <LeadStory item={lead} onOpen={() => onOpenItem(lead)} />
      {more.length ? (
        <View className="gap-2 border-t border-line pt-3">
          {more.map((item) => (
            <MoreStory item={item} key={item.id} onOpen={() => onOpenItem(item)} />
          ))}
        </View>
      ) : null}
    </TodayWidget>
  );
}
