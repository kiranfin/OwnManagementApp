import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { BottomSheet } from "../ui/BottomSheet";
import { ChevronRight, LucideIcon, Server, Activity } from "../ui/icons";
import { Text } from "../ui/Text";
import { PressableScale } from "../ui/PressableScale";

type AddChoiceSheetProps = {
  onBackend: () => void;
  onClose: () => void;
  onServer: () => void;
  visible: boolean;
};

function ChoiceRow({ description, icon: Icon, label, onPress }: { description: string; icon: LucideIcon; label: string; onPress: () => void }) {
  const tokens = useTokens();

  return (
    <PressableScale accessibilityRole="button" className="min-h-16 flex-row items-center gap-3 rounded-md bg-surface-sunken px-3.5 py-3" onPress={onPress}>
      <View className="size-10 items-center justify-center rounded-sm bg-accent-soft">
        <Icon color={tokens.accentText} size={20} />
      </View>
      <View className="min-w-0 flex-1">
        <Text variant="h6">{label}</Text>
        <Text tone="muted" variant="bodyS">
          {description}
        </Text>
      </View>
      <ChevronRight color={tokens.inkMuted} size={18} />
    </PressableScale>
  );
}

/** The plus of the overview: what is added, a backend to watch or a whole server with its agent. */
export function AddChoiceSheet({ onBackend, onClose, onServer, visible }: AddChoiceSheetProps) {
  return (
    <BottomSheet onClose={onClose} title="Was möchtest du hinzufügen?" visible={visible}>
      <View className="gap-2.5 px-5 pb-8">
        <ChoiceRow description="Eine URL, die der Agent prüft" icon={Activity} label="Backend" onPress={onBackend} />
        <ChoiceRow description="Ein Rechner mit eigenem Agent" icon={Server} label="Server" onPress={onServer} />
      </View>
    </BottomSheet>
  );
}
