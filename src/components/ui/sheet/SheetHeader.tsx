import { Pressable, View } from "react-native";
import { GestureDetector, GestureType } from "react-native-gesture-handler";
import { useTokens } from "../../../theme/useTokens";
import { X } from "../icons";
import { Text } from "../Text";

type SheetHeaderProps = {
  onClose: () => void;
  pan: GestureType;
  showHandle: boolean;
  title?: string;
};

/** Handle and title row of a sheet. This is the part that can be dragged down to close the sheet. */
export function SheetHeader({ onClose, pan, showHandle, title }: SheetHeaderProps) {
  const tokens = useTokens();
  if (!showHandle && !title) return null;

  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false}>
        {showHandle ? (
          <View className="items-center pb-1 pt-3">
            <View className="h-[5px] w-9 rounded-full bg-line-strong opacity-50" />
          </View>
        ) : null}
        {title ? (
          <View className="flex-row items-center justify-between px-5 pb-4">
            <Text variant="h3">{title}</Text>
            <Pressable accessibilityLabel="Schließen" accessibilityRole="button" className="size-11 items-center justify-center rounded-full bg-surface-sunken" hitSlop={6} onPress={onClose}>
              <X color={tokens.inkSoft} size={18} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </GestureDetector>
  );
}
