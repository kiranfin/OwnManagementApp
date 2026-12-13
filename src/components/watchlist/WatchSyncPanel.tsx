import { useEffect, useState } from "react";
import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { WatchItem } from "../../types";
import { canSyncNow, isLinked, isSyncStale, nextEpisodeTextWithTime, SYNC_COOLDOWN_MS, syncStatusText } from "../../utils/watchSync";
import { Button } from "../ui/Button";
import { AlertCircle, CalendarDays, Database, RefreshCw } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";

type WatchSyncPanelProps = {
  item: WatchItem;
  onSetAutoSync: (autoSync: boolean) => void;
  onStartLink: () => void;
  onSyncNow: () => void;
  syncing: boolean;
};

/** Redraws once the cooldown after a sync is over, so "Jetzt aktualisieren" turns active again without polling. */
function useCooldownEnd(syncedAt: string | null | undefined) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!syncedAt) return;
    const wait = SYNC_COOLDOWN_MS - (Date.now() - new Date(syncedAt).getTime());
    if (wait <= 0) return;
    const timeout = setTimeout(() => setTick((tick) => tick + 1), wait);
    return () => clearTimeout(timeout);
  }, [syncedAt]);
}

/**
 * Sync block of the detail sheet. A linked entry shows the next episode, the sync state, the auto sync switch and
 * "Jetzt aktualisieren". An entry without a database link offers to link it.
 */
export function WatchSyncPanel({ item, onSetAutoSync, onStartLink, onSyncNow, syncing }: WatchSyncPanelProps) {
  const tokens = useTokens();
  useCooldownEnd(item.syncedAt);

  if (!isLinked(item)) {
    return (
      <View className="gap-3 rounded-md bg-surface-sunken p-4">
        <View className="flex-row items-start gap-3">
          <Database color={tokens.inkSoft} size={20} />
          <Text className="flex-1" tone="soft" variant="bodyS">
            Nicht mit einer Datenbank verknüpft. Verknüpfe den Eintrag, damit neue Folgen und Termine von selbst erscheinen.
          </Text>
        </View>
        <Button block icon={Database} onPress={onStartLink} variant="outline">
          Mit Datenbank verknüpfen
        </Button>
      </View>
    );
  }

  const next = nextEpisodeTextWithTime(item);
  const status = syncStatusText(item) ?? "Noch nicht abgeglichen";

  return (
    <View className="gap-3">
      {next ? (
        <View className="flex-row items-center gap-3 rounded-md bg-tag-plum px-4 py-3">
          <CalendarDays color={tokens.tagPlumText} size={20} />
          <View className="min-w-0 flex-1">
            <Text className="text-tag-plum-text" variant="caption">
              Nächste Folge
            </Text>
            <Text className="text-tag-plum-text" numberOfLines={1} variant="h6">
              {next}
            </Text>
          </View>
        </View>
      ) : null}

      <ListGroup>
        <ListRow
          icon={RefreshCw}
          iconTone="plum"
          right={<Switch accessibilityLabel="Automatisch aktualisieren" onChange={onSetAutoSync} value={item.autoSync !== false} />}
          subtitle={status}
          title="Automatisch aktualisieren"
        />
      </ListGroup>

      {isSyncStale(item) ? (
        <View className="flex-row items-start gap-2 px-1">
          <AlertCircle color={tokens.warningText} size={16} />
          <Text className="flex-1" tone="warning" variant="bodyS">
            Seit über einem Tag nicht aktualisiert. Die Quelle ist vielleicht gerade nicht erreichbar.
          </Text>
        </View>
      ) : null}

      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button block disabled={!canSyncNow(item)} icon={RefreshCw} loading={syncing} onPress={onSyncNow} variant="secondary">
            Jetzt aktualisieren
          </Button>
        </View>
        <Button onPress={onStartLink} variant="ghost">
          Ändern
        </Button>
      </View>
    </View>
  );
}
