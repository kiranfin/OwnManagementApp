import { useState } from "react";
import { Pressable, View } from "react-native";
import { Button } from "../ui/Button";
import { ColorPicker } from "../ui/ColorPicker";
import { ChevronDown, ChevronUp } from "../ui/icons";
import { Text } from "../ui/Text";
import { accentHsv, accentName, accentTokensOf, isSameAccent, type AccentChoice } from "../../theme/accent";
import { accentIds, accentPresets, type ThemeMode } from "../../theme/palette";

type AccentPickerProps = {
  mode: ThemeMode;
  onChange: (accent: AccentChoice) => void;
  value: AccentChoice;
};

/** Six round swatches for the presets. "Weitere Farben" unfolds a color picker for any other color. */
export function AccentPicker({ mode, onChange, value }: AccentPickerProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <View>
      <View className="flex-row items-center px-4 pb-2.5 pt-3.5">
        <Text className="flex-1" variant="body">
          Akzentfarbe
        </Text>
        <Text tone="accent" variant="bodyS">
          {accentName(value)}
        </Text>
      </View>
      <View className="flex-row gap-2.5 px-4 pb-3">
        {accentIds.map((id) => {
          const choice: AccentChoice = { type: "preset", id };
          const selected = isSameAccent(choice, value);

          return (
            <Pressable
              accessibilityLabel={`Akzentfarbe ${accentPresets[id].name}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className={`size-11 items-center justify-center rounded-full border-2 ${selected ? "border-ink" : "border-transparent"}`}
              key={id}
              onPress={() => onChange(choice)}
            >
              <View className="size-[30px] rounded-full" style={{ backgroundColor: accentTokensOf(choice, mode).accent }} />
            </Pressable>
          );
        })}
      </View>
      <View className="items-start px-4 pb-4">
        <Button
          icon={pickerOpen ? ChevronUp : ChevronDown}
          onPress={() => setPickerOpen((open) => !open)}
          size="sm"
          variant="secondary"
        >
          {pickerOpen ? "Weniger Farben" : "Weitere Farben"}
        </Button>
      </View>
      {pickerOpen ? (
        <View className="items-center pb-5">
          <ColorPicker
            accessibilityLabel="Eigene Akzentfarbe"
            onChange={(color) => onChange({ type: "custom", ...color })}
            value={accentHsv(value)}
          />
        </View>
      ) : null}
    </View>
  );
}
