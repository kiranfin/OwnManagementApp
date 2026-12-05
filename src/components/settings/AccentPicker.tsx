import { Pressable, View } from "react-native";
import { Text } from "../ui/Text";
import { AccentId, accentIds, accentPresets } from "../../theme/palette";

type AccentPickerProps = {
  onChange: (accent: AccentId) => void;
  value: AccentId;
};

/** Row of six round swatches, one per accent preset. The selected one gets an ink ring. */
export function AccentPicker({ onChange, value }: AccentPickerProps) {
  return (
    <View>
      <View className="flex-row items-center px-4 pb-2.5 pt-3.5">
        <Text className="flex-1" variant="body">
          Akzentfarbe
        </Text>
        <Text tone="accent" variant="bodyS">
          {accentPresets[value].name}
        </Text>
      </View>
      <View className="flex-row gap-2.5 px-4 pb-4">
        {accentIds.map((id) => {
          const selected = id === value;

          return (
            <Pressable
              accessibilityLabel={`Akzentfarbe ${accentPresets[id].name}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className={`size-11 items-center justify-center rounded-full border-2 ${selected ? "border-ink" : "border-transparent"}`}
              key={id}
              onPress={() => onChange(id)}
            >
              <View className="size-[30px] rounded-full" style={{ backgroundColor: accentPresets[id].light.accent }} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
