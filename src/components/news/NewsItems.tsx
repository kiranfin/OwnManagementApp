import { Pressable, View } from "react-native";
import { NewsItem } from "../../types";
import { Text } from "../ui/Text";
import { NewsImage } from "./NewsImage";
import { PressableScale } from "../ui/PressableScale";

/** Red card for an Eilmeldung, shown above everything else in the top feed. */
export function NewsBreakingCard({ age, item, onPress }: { age: string | null; item: NewsItem; onPress: () => void }) {
  return (
    <PressableScale
      accessibilityHint="Öffnet den Artikel"
      accessibilityLabel={`Eilmeldung: ${item.title}`}
      accessibilityRole="link"
      className="gap-1.5 rounded-md bg-danger-soft p-3.5"
      onPress={onPress}
    >
      <View className="flex-row items-center gap-2">
        <View className="h-5 justify-center rounded-full bg-danger px-2">
          <Text className="text-on-danger" variant="caption">
            EIL
          </Text>
        </View>
        {age ? (
          <Text tone="danger" variant="caption">
            {age}
          </Text>
        ) : null}
      </View>
      <Text variant="h6">{item.title}</Text>
    </PressableScale>
  );
}

/** Compact headline row with the thumbnail on the right. Rows sit in one ListGroup. */
export function NewsRow({ item, meta, onPress }: { item: NewsItem; meta: string | null; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" className="flex-row items-start gap-3 px-4 py-3.5 active:opacity-70" onPress={onPress}>
      <View className="min-w-0 flex-1 gap-0.5">
        {item.topline ? (
          <Text numberOfLines={1} tone="accent" variant="caption">
            {item.topline}
          </Text>
        ) : null}
        <Text numberOfLines={3} variant="label">
          {item.title}
        </Text>
        {item.summary ? (
          <Text numberOfLines={2} tone="muted" variant="bodyS">
            {item.summary}
          </Text>
        ) : null}
        {meta ? (
          <Text className="mt-1" tone="muted" variant="caption">
            {meta}
          </Text>
        ) : null}
      </View>
      <NewsImage style={{ borderRadius: 12, height: 76, marginTop: 2, width: 76 }} uri={item.imageUrl} />
    </Pressable>
  );
}
