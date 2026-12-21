import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Search, X } from "./icons";
import { Input } from "./Input";

type SearchFieldProps = {
  autoFocus?: boolean;
  onChangeText: (text: string) => void;
  placeholder?: string;
  value: string;
};

/** Full-radius sunken search input, 44px, with a clear button. */
export function SearchField({ autoFocus, onChangeText, placeholder = "Suchen", value }: SearchFieldProps) {
  const tokens = useTokens();

  return (
    <View className="h-11 flex-row items-center gap-2 rounded-full bg-surface-sunken pl-3 pr-2">
      <Search color={tokens.inkMuted} size={18} />
      <Input
        accessibilityLabel={placeholder}
        autoFocus={autoFocus}
        className="flex-1 text-base text-ink"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={tokens.inkMuted}
        returnKeyType="search"
        value={value}
      />
      {value ? (
        <Pressable accessibilityLabel="Suche leeren" className="size-7 items-center justify-center rounded-full bg-line" hitSlop={8} onPress={() => onChangeText("")}>
          <X color={tokens.inkSoft} size={14} />
        </Pressable>
      ) : null}
    </View>
  );
}
