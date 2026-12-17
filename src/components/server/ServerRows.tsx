import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { PendingConnect, ServerView } from "../../types";
import { serverSubtitle, serverTagClasses, serverUsage, usageTone } from "../../utils/server";
import { PendingRow } from "./PendingRow";
import { ProgressRing } from "../ui/ProgressRing";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";

const RING_SIZE = 36;
const RING_STROKE = 4;

/** Colored tile with the short name of a server. */
export function ServerTag({ server, size = 32 }: { server: Pick<ServerView, "color" | "short">; size?: number }) {
  const classes = serverTagClasses(server.color);

  return (
    <View className={`items-center justify-center rounded-xs ${classes.box}`} style={{ height: size, width: size }}>
      <Text className={classes.text} variant="caption">
        {server.short}
      </Text>
    </View>
  );
}

function Rings({ server }: { server: ServerView }) {
  const tokens = useTokens();
  const usage = serverUsage(server.live);
  const rings = [
    { label: "CPU", value: usage.cpu },
    { label: "RAM", value: usage.ram },
    { label: "Platte", value: usage.disk }
  ];
  const color = { accent: tokens.accent, danger: tokens.danger, warning: tokens.warning };

  return (
    <View className="flex-row gap-1">
      {rings.map((ring) => (
        <View className="w-10 items-center gap-0.5" key={ring.label}>
          <ProgressRing
            accessibilityLabel={ring.value != null ? `${ring.label} ${Math.round(ring.value)} Prozent` : `${ring.label} unbekannt`}
            color={color[usageTone(ring.value)]}
            size={RING_SIZE}
            stroke={RING_STROKE}
            trackColor={tokens.surfaceSunken}
            value={(ring.value ?? 0) / 100}
          >
            <Text tabular variant="caption">
              {ring.value != null ? Math.round(ring.value) : "-"}
            </Text>
          </ProgressRing>
          <Text tone="muted" variant="caption">
            {ring.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

type ServerRowsProps = {
  onOpenPending: (pending: PendingConnect) => void;
  onSelect: (id: string) => void;
  pending: PendingConnect[];
  selectedId: string | null;
  servers: ServerView[];
};

/** One row per server: tag, name, provider and place, and three rings (or "Agent weg" / "Wartet auf Agent"). Started connections wait below. */
export function ServerRows({ onOpenPending, onSelect, pending, selectedId, servers }: ServerRowsProps) {
  return (
    <View className="gap-2.5">
      <SectionTitle>Server</SectionTitle>
      <View className="rounded-md border border-line bg-surface px-3.5">
        {servers.map((server, index) => (
          <Pressable
            accessibilityLabel={`${server.name}, ${serverSubtitle(server)}`}
            accessibilityRole="button"
            accessibilityState={{ selected: server.id === selectedId }}
            className={`min-h-16 flex-row items-center gap-3 py-3.5 active:opacity-70 ${index > 0 ? "border-t border-line" : ""}`}
            key={server.id}
            onPress={() => onSelect(server.id)}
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
            {server.agent.state === "online" && server.live ? (
              <Rings server={server} />
            ) : (
              <StatusPill label={server.agent.state === "waiting" ? "Wartet auf Agent" : "Agent weg"} tone="warning" />
            )}
          </Pressable>
        ))}
        {pending.map((entry, index) => (
          <PendingRow divided={servers.length > 0 || index > 0} key={entry.connectId} onOpen={onOpenPending} pending={entry} />
        ))}
      </View>
    </View>
  );
}
