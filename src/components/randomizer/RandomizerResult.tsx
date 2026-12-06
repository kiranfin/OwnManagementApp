import { Animated } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Card } from "../ui/Card";
import { Coins, Dices } from "../ui/icons";
import { Text } from "../ui/Text";

type RandomizerResultProps = {
  /** Number of options when drawing from a list, for the caption. */
  choiceCount: number;
  mode: "coin" | "choices";
  /** Animated values driven by the screen while rolling. */
  pulse: Animated.Value;
  reveal: Animated.Value;
  result: string | null;
  spin: Animated.Value;
};

/** Result card: the accent coin disc spins, then shows the outcome in h2. */
export function RandomizerResult({ choiceCount, mode, pulse, reveal, result, spin }: RandomizerResultProps) {
  const tokens = useTokens();
  const Icon = mode === "coin" ? Coins : Dices;
  const animatedStyle = {
    opacity: reveal,
    transform: [
      { rotateY: spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", mode === "coin" ? "1080deg" : "720deg"] }) },
      { scale: Animated.multiply(pulse, spin.interpolate({ inputRange: [0, 0.62, 1], outputRange: [0.96, 1.1, 1] })) }
    ]
  };

  return (
    <Card className="items-center py-6">
      <Animated.View className="size-24 items-center justify-center rounded-full border-[6px] border-accent bg-accent-soft" style={animatedStyle}>
        <Icon color={tokens.accentText} size={36} />
      </Animated.View>
      <Text className="mt-2" tone="muted" variant="caption">
        {result ? "Ergebnis" : mode === "coin" ? "Kopf oder Zahl" : "Bereit"}
      </Text>
      <Text adjustsFontSizeToFit className="max-w-[88%] text-center" numberOfLines={2} variant="h2">
        {result ?? (mode === "coin" ? "Münze werfen" : "Auswahl starten")}
      </Text>
      {mode === "choices" && result ? (
        <Text tone="muted" variant="bodyS">
          aus {choiceCount} Optionen
        </Text>
      ) : null}
    </Card>
  );
}

