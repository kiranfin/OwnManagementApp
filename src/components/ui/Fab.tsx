import { Pressable } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { LucideIcon, Plus } from "./icons";
import { Text } from "./Text";

type FabProps = {
  icon?: LucideIcon;
  /** Short label, e.g. "Todo" or "Aufgabe". The plus icon already says "new". */
  label: string;
  onPress: () => void;
};

/** Floating create button, bottom right. Every list module uses this one. */
export function Fab({ icon: Icon = Plus, label, onPress }: FabProps) {
  const tokens = useTokens();

  return (
    <Pressable
      accessibilityLabel={`Neu: ${label}`}
      accessibilityRole="button"
      className="absolute bottom-0 right-0 h-[52px] flex-row items-center gap-2 rounded-full bg-accent pl-4 pr-5 shadow-lg active:opacity-70"
      onPress={onPress}
    >
      <Icon color={tokens.onAccent} size={20} strokeWidth={2.4} />
      <Text tone="onAccent" variant="label">
        {label}
      </Text>
    </Pressable>
  );
}
