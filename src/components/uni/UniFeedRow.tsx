import { View } from "react-native";
import { UniFeedStatus } from "../../types";
import { feedLine, uniSourceName } from "../../utils/uniFeeds";
import { Button } from "../ui/Button";
import { Calendar, FileText } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Text } from "../ui/Text";

type UniFeedRowProps = {
  feed: UniFeedStatus;
  onChange: () => void;
  /** Injected so the status line is testable and ticks with the screen. */
  now?: Date;
};

/** One saved calendar link: host and the end of the link, when it was read last, and the way to replace it. */
export function UniFeedRow({ feed, now, onChange }: UniFeedRowProps) {
  const line = feedLine(feed, now);

  return (
    <View className="min-h-16 flex-row items-center gap-3 py-3 pl-4 pr-1">
      <IconTile icon={feed.source === "CAMPUS" ? Calendar : FileText} size={40} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="h6">{uniSourceName(feed.source)}</Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {feed.host}, {feed.urlHint}
        </Text>
        <Text tone={line.failed ? "danger" : "success"} variant="caption">
          {line.text}
        </Text>
      </View>
      <Button onPress={onChange} variant="ghost">
        {feed.failingSince ? "Neuer Link" : "Ändern"}
      </Button>
    </View>
  );
}
