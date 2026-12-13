import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { UniColor } from "../../types";
import { courseInk } from "./toneInk";

const COLORS: { color: UniColor; label: string }[] = [
  { color: "BLUE", label: "Blau" },
  { color: "PLUM", label: "Pflaume" },
  { color: "AMBER", label: "Senf" },
  { color: "TEAL", label: "Türkis" },
  { color: "RED", label: "Rot" },
  { color: "GREEN", label: "Grün" },
  { color: "STONE", label: "Stein" }
];

type UniColorDotsProps = { onChange: (color: UniColor) => void; value: UniColor };

/** The seven course colors as dots, the chosen one with a ring. Each dot is 44px to hit. */
export function UniColorDots({ onChange, value }: UniColorDotsProps) {
  const tokens = useTokens();

  return (
    <View accessibilityLabel="Farbe" accessibilityRole="radiogroup" className="flex-row justify-between">
      {COLORS.map((entry) => {
        const selected = entry.color === value;
        const ink = courseInk(tokens, entry.color);

        return (
          <Pressable accessibilityLabel={entry.label} accessibilityRole="radio" accessibilityState={{ checked: selected }} className="size-11 items-center justify-center" key={entry.color} onPress={() => onChange(entry.color)}>
            <View className="size-8 items-center justify-center rounded-full" style={selected ? { borderColor: ink, borderWidth: 2 } : undefined}>
              <View className="size-6 rounded-full" style={{ backgroundColor: ink }} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
