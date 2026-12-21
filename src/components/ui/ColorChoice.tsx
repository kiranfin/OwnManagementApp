import { useState } from "react";
import { Pressable, View } from "react-native";
import { hexToHsv, hsvToHex } from "../../theme/color";
import { isHexColor } from "../../theme/userColor";
import { HexColor } from "../../types/tag";
import { Button } from "./Button";
import { ColorPicker } from "./ColorPicker";
import { ChevronDown, ChevronUp } from "./icons";

export type ColorOption<T extends string> = { label: string; swatch: string; value: T };

const WHEEL_SIZE = 260;
const NO_COLOR = { hue: 0, saturation: 0, value: 0.5 };

type ColorChoiceProps<T extends string> = {
  /** Names the group for screen readers. */
  accessibilityLabel?: string;
  onChange: (color: T | HexColor) => void;
  options: readonly ColorOption<T>[];
  value: T | HexColor;
};

/**
 * The preset colors as dots, the chosen one with a ring, each 44px to hit. "Weitere Farben" unfolds the color wheel
 * for any other color; a color picked there gets its own dot.
 */
export function ColorChoice<T extends string>({ accessibilityLabel = "Farbe", onChange, options, value }: ColorChoiceProps<T>) {
  const [wheelOpen, setWheelOpen] = useState(false);
  const preset = options.find((option) => option.value === value);
  const custom = !preset && isHexColor(value) ? value : undefined;
  const shownHex = preset?.swatch ?? custom;

  return (
    <View className="gap-1.5">
      <View accessibilityLabel={accessibilityLabel} accessibilityRole="radiogroup" className="flex-row flex-wrap">
        {options.map((option) => (
          <Dot color={option.swatch} key={option.value} label={option.label} onPress={() => onChange(option.value)} selected={option.value === value} />
        ))}
        {custom ? <Dot color={custom} label="Eigene Farbe" onPress={() => setWheelOpen(true)} selected /> : null}
      </View>
      <View className="items-start">
        <Button icon={wheelOpen ? ChevronUp : ChevronDown} onPress={() => setWheelOpen((open) => !open)} size="sm" variant="secondary">
          {wheelOpen ? "Weniger Farben" : "Weitere Farben"}
        </Button>
      </View>
      {wheelOpen ? (
        <View className="items-center py-2">
          <ColorPicker
            accessibilityLabel={`${accessibilityLabel}, eigene Farbe`}
            onChange={(color) => onChange(hsvToHex(color) as HexColor)}
            size={WHEEL_SIZE}
            value={(shownHex ? hexToHsv(shownHex) : null) ?? NO_COLOR}
          />
        </View>
      ) : null}
    </View>
  );
}

function Dot({ color, label, onPress, selected }: { color: string; label: string; onPress: () => void; selected: boolean }) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="radio" accessibilityState={{ checked: selected }} className="size-11 items-center justify-center" onPress={onPress}>
      <View className="size-8 items-center justify-center rounded-full" style={selected ? { borderColor: color, borderWidth: 2 } : undefined}>
        <View className="size-6 rounded-full" style={{ backgroundColor: color }} />
      </View>
    </Pressable>
  );
}
