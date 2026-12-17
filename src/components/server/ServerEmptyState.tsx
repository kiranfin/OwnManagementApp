import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { PendingConnect } from "../../types";
import { Button } from "../ui/Button";
import { Server } from "../ui/icons";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { PendingRow } from "./PendingRow";

const GRID_COLUMNS = 9;
const GRID_ROWS = 5;
const DOT_SIZE = 4;
const DOT_GAP = 14;
const ICON_TILE = 64;

type ServerEmptyStateProps = {
  onCancelPending: (pending: PendingConnect) => void;
  onConnect: () => void;
  onOpenPending: (pending: PendingConnect) => void;
  pending: PendingConnect[];
};

/** Dots behind the icon, so the empty page has some shape without a picture. */
function DotGrid() {
  const rows = Array.from({ length: GRID_ROWS }, (_, row) => row);
  const columns = Array.from({ length: GRID_COLUMNS }, (_, column) => column);

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ gap: DOT_GAP }}>
      {rows.map((row) => (
        <View className="flex-row" key={row} style={{ gap: DOT_GAP }}>
          {columns.map((column) => (
            <View className="rounded-full bg-line" key={column} style={{ height: DOT_SIZE, width: DOT_SIZE }} />
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * No server yet: there is no default one, a server appears when its agent reports. Started connections stay listed
 * under "Angefangen", so a closed sheet does not lose them.
 */
export function ServerEmptyState({ onCancelPending, onConnect, onOpenPending, pending }: ServerEmptyStateProps) {
  const tokens = useTokens();

  return (
    <View className="gap-6">
      <View className="items-center gap-4 pt-6">
        <View className="items-center justify-center">
          <DotGrid />
          <View className="absolute items-center justify-center rounded-lg bg-accent-soft" style={{ height: ICON_TILE, width: ICON_TILE }}>
            <Server color={tokens.accentText} size={28} />
          </View>
        </View>
        <View className="items-center gap-1.5">
          <Text variant="h3">Noch kein Server</Text>
          <Text className="max-w-xs text-center" tone="muted" variant="body">
            Verbinde deinen ersten Server. Ein kleiner Agent misst die Auslastung und prüft deine Backends.
          </Text>
        </View>
        <Button onPress={onConnect}>Neu verbinden</Button>
      </View>

      {pending.length > 0 ? (
        <View className="gap-2.5">
          <SectionTitle>Angefangen</SectionTitle>
          <View className="rounded-md border border-line bg-surface px-3.5">
            {pending.map((entry, index) => (
              <PendingRow divided={index > 0} key={entry.connectId} onCancel={onCancelPending} onOpen={onOpenPending} pending={entry} />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
