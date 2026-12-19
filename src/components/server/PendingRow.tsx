import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { PendingConnect } from "../../types";
import { formatTimeOfDay } from "../../utils/server";
import { pendingShort } from "../../utils/serverConnect";
import { X } from "../ui/icons";
import { Text } from "../ui/Text";

type PendingRowProps = {
  /** Draws the divider above, for a row below another one. */
  divided?: boolean;
  /** The x button: withdraws the command, the row disappears. */
  onCancel: (pending: PendingConnect) => void;
  onOpen: (pending: PendingConnect) => void;
  pending: PendingConnect;
};

/** A connection that was started and has no server yet: dashed tile, name, until when it waits, "Befehl" and an x to cancel. */
export function PendingRow({ divided, onCancel, onOpen, pending }: PendingRowProps) {
  const tokens = useTokens();

  return (
    <View className={`min-h-16 flex-row items-center gap-1 ${divided ? "border-t border-line" : ""}`}>
      <Pressable
        accessibilityLabel={`${pending.name}, wartet auf Verbindung. Befehl anzeigen`}
        accessibilityRole="button"
        className="min-h-16 flex-1 flex-row items-center gap-3 py-3.5 active:opacity-70"
        onPress={() => onOpen(pending)}
      >
        <View className="size-8 items-center justify-center rounded-xs border border-dashed border-line-strong">
          <Text tone="muted" variant="caption">
            {pendingShort(pending.name)}
          </Text>
        </View>
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} variant="h6">
            {pending.name}
          </Text>
          <Text numberOfLines={1} tone="muted" variant="bodyS">{`Wartet auf Verbindung, bis ${formatTimeOfDay(pending.expiresAt)}`}</Text>
        </View>
        <Text tone="accent" variant="labelS">
          Befehl
        </Text>
      </Pressable>
      <Pressable
        accessibilityLabel={`Verbindung abbrechen, ${pending.name}`}
        accessibilityRole="button"
        className="size-11 items-center justify-center rounded-full active:opacity-70"
        hitSlop={4}
        onPress={() => onCancel(pending)}
      >
        <X color={tokens.inkMuted} size={18} />
      </Pressable>
    </View>
  );
}
