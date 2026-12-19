import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { BulkServiceItem } from "../../api/server.api";
import { useDiscoveredServices } from "../../hooks/useServer";
import { useTokens } from "../../theme/useTokens";
import { DiscoveredService, ServerView } from "../../types";
import { formatBytes } from "../../utils/server";
import { discoveredMeta } from "../../utils/serviceText";
import { addLabel, checkedBackends, hiddenNote, offeredBackends } from "../../utils/serverConnect";
import { Button } from "../ui/Button";
import { Checkbox } from "../ui/Checkbox";
import { CheckCircle2, Plus } from "../ui/icons";
import { Text } from "../ui/Text";
import { LoadingIndicator } from "../ui/LoadingIndicator";

/** The agent sends its first scan with its second report, so an empty list is asked for again for this long. */
const SEARCH_MS = 30 * 1000;
const SEARCH_POLL_MS = 4000;
/** The most backends the backend takes in one go. */
const MAX_PICKED = 20;

type ConnectBackendsStepProps = {
  adding: boolean;
  /** The backend form for a URL that was not found. */
  onAddCustom: () => void;
  /** Called with what was picked, nothing picked means the step is just closed. */
  onAdd: (items: BulkServiceItem[]) => void;
  onSkip: () => void;
  /** The connected server from the overview, for the green box. Null while the overview has not caught up. */
  server: ServerView | null;
  serverId: string;
  serverName: string;
};

function hostLine(server: ServerView | null) {
  const info = server?.info;
  const parts = [
    info?.os,
    info?.cpuCount ? `${info.cpuCount} CPU` : null,
    info?.memTotal ? `${formatBytes(info.memTotal, 0)} RAM` : null,
    server?.live?.cpu != null ? `CPU jetzt ${Math.round(server.live.cpu)} %` : null
  ];
  return parts.filter(Boolean).join(", ");
}

function toItem(entry: DiscoveredService): BulkServiceItem {
  return { kind: entry.kind, name: entry.name, target: entry.suggestedTarget };
}

/** Step 3: the connected server and the backends the agent found on it, all ticked. */
export function ConnectBackendsStep({ adding, onAdd, onAddCustom, onSkip, server, serverId, serverName }: ConnectBackendsStepProps) {
  const tokens = useTokens();
  const found = useDiscoveredServices(serverId, true);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [waited, setWaited] = useState(false);
  const { refetch } = found;

  const all = found.data ?? [];
  const offered = offeredBackends(all);
  const picked = checkedBackends(offered, off).slice(0, MAX_PICKED);
  const searching = offered.length === 0 && !waited;
  const hidden = hiddenNote(all);
  const hostInfo = hostLine(server);

  useEffect(() => {
    if (offered.length > 0) return undefined;
    const poll = setInterval(() => void refetch(), SEARCH_POLL_MS);
    const stop = setTimeout(() => setWaited(true), SEARCH_MS);
    return () => {
      clearInterval(poll);
      clearTimeout(stop);
    };
  }, [offered.length, refetch]);

  const toggle = (key: string) =>
    setOff((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  return (
    <View className="gap-5">
      <View className="gap-1 rounded-md bg-success-soft p-3.5">
        <View className="flex-row items-center gap-2">
          <CheckCircle2 color={tokens.successText} size={18} />
          <Text tone="success" variant="labelS">{`${serverName} ist verbunden`}</Text>
        </View>
        {hostInfo ? (
          <Text tone="success" variant="caption">
            {hostInfo}
          </Text>
        ) : null}
      </View>

      <View className="gap-1">
        <Text variant="h5">Welche Backends sollen geprüft werden?</Text>
        <Text tone="muted" variant="bodyS">
          Der Agent hat diese Dienste auf dem Server gefunden. Du kannst später jederzeit weitere hinzufügen.
        </Text>
      </View>

      {offered.length > 0 ? (
        <View className="rounded-md border border-line bg-surface px-3.5">
          {offered.map((entry, index) => (
            <Pressable
              accessibilityRole="none"
              className={`flex-row items-center gap-1 py-1 ${index > 0 ? "border-t border-line" : ""}`}
              key={entry.key}
              onPress={() => toggle(entry.key)}
            >
              <Checkbox accessibilityLabel={entry.name} checked={!off.has(entry.key)} onChange={() => toggle(entry.key)} />
              <View className="min-w-0 flex-1 py-2">
                <Text numberOfLines={1} variant="h6">
                  {entry.name}
                </Text>
                <Text numberOfLines={2} tone="muted" variant="bodyS">
                  {discoveredMeta(entry)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : searching ? (
        <View className="flex-row items-center gap-2.5 rounded-md bg-surface-sunken p-3.5">
          <LoadingIndicator size="inline" />
          <Text tone="soft" variant="bodyS">
            Der Agent sucht nach Backends
          </Text>
        </View>
      ) : (
        <View className="rounded-md bg-surface-sunken p-3.5">
          <Text tone="soft" variant="bodyS">
            Der Agent hat kein Backend mit HTTP gefunden. Du kannst die URL selbst eintragen.
          </Text>
        </View>
      )}

      {hidden ? (
        <Text tone="muted" variant="caption">
          {hidden}
        </Text>
      ) : null}

      <View className="gap-2.5">
        {offered.length > 0 ? (
          <Button icon={Plus} onPress={onAddCustom} variant="outline">
            Eigene URL hinzufügen
          </Button>
        ) : null}
        {offered.length === 0 && !searching ? (
          <Button onPress={onAddCustom}>URL eintragen</Button>
        ) : (
          <Button disabled={adding || searching} loading={adding} onPress={() => (picked.length ? onAdd(picked.map(toItem)) : onSkip())}>
            {addLabel(picked.length)}
          </Button>
        )}
        <Button onPress={onSkip} variant="ghost">
          Später
        </Button>
      </View>
    </View>
  );
}
