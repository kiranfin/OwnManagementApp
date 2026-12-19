import { View } from "react-native";
import { Button } from "../ui/Button";
import { Text } from "../ui/Text";

const INSTRUCTIONS = ["Öffne Scalable Capital im Browser und melde dich an.", "Gehe zu Einstellungen und dann zu Agentic Investing.", "Schalte Agentic Investing ein."];

type ScalableAllowStepProps = { failure: string | null; onNext: () => void; onOpenScalable: () => void; starting: boolean };

/** Step 1: Scalable only allows the CLI login when the person switched Agentic Investing on in their own account. */
export function ScalableAllowStep({ failure, onNext, onOpenScalable, starting }: ScalableAllowStepProps) {
  return (
    <View className="gap-5">
      <Text variant="h5">Agentic Investing einschalten</Text>
      <View className="gap-3">
        {INSTRUCTIONS.map((text, index) => (
          <View className="flex-row items-start gap-3" key={text}>
            <View className="size-6 items-center justify-center rounded-full bg-tag-teal">
              <Text className="text-tag-teal-text" variant="labelS">
                {index + 1}
              </Text>
            </View>
            <Text className="min-w-0 flex-1" variant="body">
              {text}
            </Text>
          </View>
        ))}
      </View>
      {failure ? (
        <Text accessibilityLiveRegion="polite" tone="danger" variant="body">
          {failure}
        </Text>
      ) : null}
      <View className="gap-2.5">
        <Button onPress={onOpenScalable} variant="secondary">
          Scalable öffnen
        </Button>
        <Button loading={starting} onPress={onNext}>
          Ist eingeschaltet, weiter
        </Button>
      </View>
    </View>
  );
}
