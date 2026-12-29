import { useRef, useState } from "react";
import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Input } from "../ui/Input";

/** The field a new market is named in. It goes away on Enter or when it loses the focus. */
export function NewMarketRow({ color, onCreate, onEnd }: { color: string; onCreate: (name: string) => void; onEnd: () => void }) {
  const tokens = useTokens();
  const [name, setName] = useState("");
  // Enter and the blur that follows both end the row, the market must only be created once.
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    if (name.trim()) onCreate(name.trim());
    onEnd();
  };

  return (
    <View className="flex-row items-center gap-2.5 rounded-md border border-line bg-surface py-1.5 pl-4 pr-2">
      <View className="size-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
      <Input
        accessibilityLabel="Name vom neuen Markt"
        autoCapitalize="words"
        autoFocus
        maxLength={120}
        onBlur={finish}
        onChangeText={setName}
        onSubmitEditing={finish}
        placeholder="Neuer Markt, z. B. Edeka"
        placeholderTextColor={tokens.inkMuted}
        returnKeyType="done"
        className="h-11 min-w-0 flex-1 text-[17px] font-bold text-ink"
        value={name}
      />
    </View>
  );
}

