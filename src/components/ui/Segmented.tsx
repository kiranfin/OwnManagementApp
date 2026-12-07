import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { LucideIcon } from "./icons";
import { Text } from "./Text";

export type SegmentOption<T extends string> = {
  icon?: LucideIcon;
  label: string;
  value: T;
};

type SegmentedProps<T extends string> = {
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  value: T;
};

/** Sunken pill track with a raised active segment (Kalender/Liste, Hell/Dunkel, Münze/Auswahl). */
export function Segmented<T extends string>({ onChange, options, value }: SegmentedProps<T>) {
  const tokens = useTokens();

  return (
    <View accessibilityRole="tablist" className="flex-row gap-0.5 rounded-full bg-surface-sunken p-[3px]">
      {options.map((option) => {
        const selected = option.value === value;
        const Icon = option.icon;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            className={`h-9 flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-4 ${selected ? "bg-surface shadow-sm" : ""}`}
            key={option.value}
            onPress={() => onChange(option.value)}
          >
            {Icon ? <Icon color={selected ? tokens.ink : tokens.inkMuted} size={16} /> : null}
            <Text tone={selected ? "ink" : "muted"} variant="labelS">
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
