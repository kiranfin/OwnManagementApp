import { ReactNode } from "react";
import { View } from "react-native";
import { ArrowDown, ArrowUp } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { Text } from "../ui/Text";

type WidgetEditFrameProps = {
  canMoveDown: boolean;
  canMoveUp: boolean;
  children: ReactNode;
  label: string;
  onMove: (direction: -1 | 1) => void;
};

/** Dashed frame around a widget while Heute is in reorder mode, with up and down buttons. */
export function WidgetEditFrame({ canMoveDown, canMoveUp, children, label, onMove }: WidgetEditFrameProps) {
  return (
    <View className="gap-2 rounded-md border-[1.5px] border-dashed border-accent p-2">
      <View className="flex-row items-center gap-2">
        <Text className="flex-1 pl-1" tone="accent" variant="h6">
          {label}
        </Text>
        <IconButton accessibilityLabel={`${label} nach oben`} disabled={!canMoveUp} icon={ArrowUp} onPress={() => onMove(-1)} />
        <IconButton accessibilityLabel={`${label} nach unten`} disabled={!canMoveDown} icon={ArrowDown} onPress={() => onMove(1)} />
      </View>
      <View className="opacity-60" pointerEvents="none">
        {children}
      </View>
    </View>
  );
}
