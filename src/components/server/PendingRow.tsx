import { Pressable, View } from "react-native";
import { PendingConnect } from "../../types";
import { formatTimeOfDay } from "../../utils/server";
import { pendingShort } from "../../utils/serverConnect";
import { Text } from "../ui/Text";

type PendingRowProps = {
  /** Draws the divider above, for a row below another one. */
  divided?: boolean;
  onOpen: (pending: PendingConnect) => void;
  pending: PendingConnect;
};

/** A connection that was started and has no server yet: dashed tile, name, until when it waits, and "Befehl". */
export function PendingRow({ divided, onOpen, pending }: PendingRowProps) {
  return (
    <Pressable
      accessibilityLabel={`${pending.name}, wartet auf Verbindung. Befehl anzeigen`}
      accessibilityRole="button"
      className={`min-h-16 flex-row items-center gap-3 py-3.5 active:opacity-70 ${divided ? "border-t border-line" : ""}`}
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
  );
}
