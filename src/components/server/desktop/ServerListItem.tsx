import { Pressable, View } from "react-native";
import { ServerView } from "../../../types";
import { serverSubtitle } from "../../../utils/server";
import { StatusPill, StatusTone } from "../../ui/StatusPill";
import { Text } from "../../ui/Text";
import { ServerTag } from "../ServerRows";

function pillOf(server: ServerView): { label: string; tone: StatusTone } {
  if (server.agent.state === "waiting") return { label: "Wartet", tone: "warning" };
  if (server.agent.state === "stale") return { label: "Agent weg", tone: "warning" };
  if (server.counts.offline) return { label: `${server.counts.offline} offline`, tone: "danger" };
  return { label: "Online", tone: "success" };
}

type ServerListItemProps = { first: boolean; onPress: () => void; selected: boolean; server: ServerView };

/** One server in the list of the window: tag, name, place and how it is doing. */
export function ServerListItem({ first, onPress, selected, server }: ServerListItemProps) {
  const pill = pillOf(server);

  return (
    <Pressable
      accessibilityLabel={`${server.name}, ${pill.label}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`min-h-16 flex-row items-center gap-3 px-3.5 py-2.5 ${first ? "" : "border-t border-line"} ${selected ? "bg-accent-soft" : ""}`}
      onPress={onPress}
    >
      <ServerTag server={server} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="h6">
          {server.name}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {serverSubtitle(server)}
        </Text>
      </View>
      <View>
        <StatusPill label={pill.label} tone={pill.tone} />
      </View>
    </Pressable>
  );
}
