import { View } from "react-native";
import { UniEvent } from "../../types";
import { eventSubtitle, eventTile, eventTimes } from "../../utils/uniEvents";
import { Text } from "../ui/Text";
import { UniCourseTile } from "./UniCourseTile";

/** One date of the week: course tile, title, kind with topic, the room on its own line, start and end. */
export function UniEventRow({ event }: { event: UniEvent }) {
  const times = eventTimes(event);

  return (
    <View className="min-h-14 flex-row items-center gap-3 px-4 py-2.5">
      <UniCourseTile {...eventTile(event)} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="h6">
          {event.title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {eventSubtitle(event)}
        </Text>
        {event.location ? (
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {event.location}
          </Text>
        ) : null}
      </View>
      <View className="items-end">
        <Text tabular variant="labelS">
          {times.from}
        </Text>
        <Text tabular tone="muted" variant="bodyS">
          {times.to}
        </Text>
      </View>
    </View>
  );
}
