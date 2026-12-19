import { ComponentProps } from "react";
import { View } from "react-native";
import { LoadingIndicator } from "./LoadingIndicator";
import { Text } from "./Text";

type LoadingLineProps = Pick<ComponentProps<typeof Text>, "className" | "numberOfLines" | "tone" | "variant"> & {
  /** What is happening, in German ("Standort wird gelesen"). */
  label: string;
};

/** A line of text with the small tile loader in front, for a spot that waits for something (a location, a forecast). */
export function LoadingLine({ className, label, numberOfLines = 1, tone, variant }: LoadingLineProps) {
  return (
    <View className="min-w-0 flex-row items-center gap-2">
      <LoadingIndicator size="inline" />
      <Text className={`min-w-0 flex-1 ${className ?? ""}`} numberOfLines={numberOfLines} tone={tone} variant={variant}>
        {label}
      </Text>
    </View>
  );
}
