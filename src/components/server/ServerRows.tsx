import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { PendingConnect, ServerView } from "../../types";
import { serverSubtitle, serverUsage, usageTone } from "../../utils/server";
import { PendingRow } from "./PendingRow";
import { ProgressRing } from "../ui/ProgressRing";
import { ChevronRight } from "../ui/icons";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { useColorLook } from "../ui/useColorLook";
import { SectionTitle } from "../ui/Typography";

const RING_SIZE = 36;
const RING_STROKE = 4;

/** Colored tile with the short name of a server. */
export function ServerTag({ server, size = 32 }: { server: Pick<ServerView, "color" | "short">; size?: number }) {
  const look = useColorLook()(server.color);

  return (
    <View className={`items-center justify-center rounded-xs ${look.box}`} style={[{ height: size, width: size }, look.boxStyle]}>
      <Text className={look.text} style={look.textStyle} variant="caption">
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
  onCancelPending: (pending: PendingConnect) => void;
  onOpen: (server: ServerView) => void;
  onOpenPending: (pending: PendingConnect) => void;
  pending: PendingConnect[];
  servers: ServerView[];
};

/** One row per server: tag, name, provider and place, three rings (or "Agent weg" / "Wartet auf Agent") and a chevron to its page. Started connections wait below. */
export function ServerRows({ onCancelPending, onOpen, onOpenPending, pending, servers }: ServerRowsProps) {
  const tokens = useTokens();

  return (
    <View className="gap-2.5">
      <SectionTitle>Server</SectionTitle>
      <View className="rounded-md border border-line bg-surface px-3.5">
        {servers.map((server, index) => (
          <Pressable
            accessibilityLabel={`${server.name}, ${serverSubtitle(server)}`}
            accessibilityRole="button"
            className={`min-h-16 flex-row items-center gap-3 py-3.5 active:opacity-70 ${index > 0 ? "border-t border-line" : ""}`}
            key={server.id}
            onPress={() => onOpen(server)}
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
            <ChevronRight color={tokens.inkMuted} size={18} />
          </Pressable>
        ))}
        {pending.map((entry, index) => (
          <PendingRow divided={servers.length > 0 || index > 0} key={entry.connectId} onCancel={onCancelPending} onOpen={onOpenPending} pending={entry} />
        ))}
      </View>
    </View>
  );
}
