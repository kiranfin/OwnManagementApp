import { View } from "react-native";
import { Text } from "./Text";

type StepBarProps = {
  /** Current step, counted from 1. */
  step: number;
  /** One short name per step, "Adresse", "Befehl". */
  titles: readonly string[];
};

/** The progress strip at the top of a multi step sheet: one bar per step and "Schritt 2 von 3, Befehl". */
export function StepBar({ step, titles }: StepBarProps) {
  return (
    <View className="gap-2 px-5 pb-4">
      <View className="flex-row gap-1.5">
        {titles.map((title, index) => (
          <View className={`h-1 flex-1 rounded-full ${index < step ? "bg-accent" : "bg-line"}`} key={title} />
        ))}
      </View>
      <Text tone="muted" variant="caption">{`Schritt ${step} von ${titles.length}, ${titles[step - 1]}`}</Text>
    </View>
  );
}
