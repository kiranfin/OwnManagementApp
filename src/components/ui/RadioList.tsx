import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Check } from "./icons";
import { Text } from "./Text";

export type RadioOption<T extends string> = {
  label: string;
  subtitle?: string;
  value: T;
};

type RadioListProps<T extends string> = {
  onChange: (value: T) => void;
  options: RadioOption<T>[];
  value: T;
};

/** Single choice from a few rows on a surface: round indicator on the right, optional second line. Rows are 56px. */
export function RadioList<T extends string>({ onChange, options, value }: RadioListProps<T>) {
  const tokens = useTokens();

  return (
    <View accessibilityRole="radiogroup" className="overflow-hidden rounded-md border border-line bg-surface px-4">
      {options.map((option, index) => {
        const active = option.value === value;
        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            className={`min-h-14 flex-row items-center gap-3 py-2 active:opacity-70 ${index > 0 ? "border-t border-line" : ""}`}
            key={option.value}
            onPress={() => onChange(option.value)}
          >
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} variant={active ? "h6" : "body"}>
                {option.label}
              </Text>
              {option.subtitle ? (
                <Text numberOfLines={1} tone="muted" variant="bodyS">
                  {option.subtitle}
                </Text>
              ) : null}
            </View>
            <View className={`size-[22px] items-center justify-center rounded-full ${active ? "bg-accent" : "border-2 border-line-strong"}`}>
              {active ? <Check color={tokens.onAccent} size={13} strokeWidth={3} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
