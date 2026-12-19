import { View } from "react-native";
import { clockText, useSecondsLeft } from "../../hooks/useSecondsLeft";
import { ScalableLoginStart } from "../../types";
import { Button } from "../ui/Button";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { Text } from "../ui/Text";

type ScalableCodeStepProps = { login: ScalableLoginStart; onCancel: () => void; onOpen: () => void };

/** Step 2: the code of the device login. The person confirms it on Scalable's own page, the app waits and asks the server. */
export function ScalableCodeStep({ login, onCancel, onOpen }: ScalableCodeStepProps) {
  const seconds = useSecondsLeft(Date.parse(login.expiresAt));

  return (
    <View className="items-center gap-5">
      {login.code ? (
        <View accessibilityLabel={`Code ${login.code.split("").join(" ")}`} className="items-center gap-1 rounded-md bg-surface-sunken px-6 py-4">
          <Text selectable tabular variant="h2">
            {login.code}
          </Text>
          <Text tabular tone="muted" variant="bodyS">
            {`Gültig noch ${clockText(seconds)}`}
          </Text>
        </View>
      ) : null}
      <Button onPress={onOpen}>Bei Scalable bestätigen</Button>
      <View className="flex-row items-center gap-2">
        <LoadingIndicator />
        <Text tone="muted" variant="body">
          Warte auf deine Bestätigung
        </Text>
      </View>
      <Text className="text-center" tone="muted" variant="bodyS">
        Der Server meldet sich nur zum Lesen an und kennt nur feste Lesebefehle. Kaufen, Verkaufen und Sparpläne ändern sind gesperrt.
      </Text>
      <Button onPress={onCancel} variant="outline">
        Abbrechen
      </Button>
    </View>
  );
}
