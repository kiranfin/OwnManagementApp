import { useState } from "react";
import { View } from "react-native";
import { useUsageAccess } from "../../hooks/useSleep";
import { useTokens } from "../../theme/useTokens";
import { SLEEP_GOAL_MAX, SLEEP_GOAL_MIN, SLEEP_GOAL_STEP_MIN, formatDuration } from "../../utils/sleep";
import { Button } from "../ui/Button";
import { Check, Moon } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Stepper } from "../ui/Stepper";
import { Text } from "../ui/Text";

type SleepSetupProps = { initialGoalMin: number; onDone: (goalMin: number) => void };

/**
 * First start of the sleep page in three steps: what the app does, the access to the usage data (granted in the Android
 * settings) and the sleep goal. Nothing is read before the last step is done.
 */
export function SleepSetup({ initialGoalMin, onDone }: SleepSetupProps) {
  const tokens = useTokens();
  const access = useUsageAccess();
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState(initialGoalMin);

  return (
    <View className="gap-4 rounded-md border border-line bg-surface px-4 pb-4 pt-3.5">
      <View className="flex-row items-center gap-3">
        <IconTile icon={Moon} size={36} tone="night" />
        <View className="flex-1">
          <Text variant="h6">Schlaf ohne Uhr</Text>
          <Text tone="muted" variant="bodyS">{`Schritt ${step} von 3`}</Text>
        </View>
      </View>
      {step === 1 ? (
        <>
          <Text tone="soft" variant="bodyS">Die App rechnet jede Nacht aus der Handynutzung aus: wann du es abends weglegst und morgens wieder in die Hand nimmst. Du musst nichts starten, es läuft nichts im Hintergrund.</Text>
          <Text tone="soft" variant="bodyS">Gespeichert werden nur die fertigen Nächte, nie die einzelnen Zeiten am Handy. Stimmt eine Nacht nicht, korrigierst du sie in der App.</Text>
          <Button block onPress={() => setStep(2)}>
            Weiter
          </Button>
        </>
      ) : null}
      {step === 2 ? (
        <>
          <Text tone="soft" variant="bodyS">
            {access.available
              ? "Android gibt diese Zeiten nur frei, wenn du den Nutzungsdatenzugriff erlaubst. Suche OwnManagement in der Liste und schalte den Zugriff ein."
              : "Diese Version der App kann die Handynutzung noch nicht lesen. Installiere die neue Version, dann geht es hier weiter."}
          </Text>
          {access.granted ? (
            <View className="flex-row items-center gap-2">
              <Check color={tokens.successText} size={18} />
              <Text tone="success" variant="labelS">Zugriff erlaubt</Text>
            </View>
          ) : access.available ? (
            <Button block onPress={access.openSettings} variant="secondary">
              Einstellungen öffnen
            </Button>
          ) : null}
          <Button block disabled={!access.granted} onPress={() => setStep(3)}>
            Weiter
          </Button>
        </>
      ) : null}
      {step === 3 ? (
        <>
          <Text tone="soft" variant="bodyS">Wie viel Schlaf brauchst du pro Nacht? Daran messen die Karten, ob eine Nacht gut war.</Text>
          <Stepper accessibilityLabel="Schlafziel in Minuten" live max={SLEEP_GOAL_MAX} min={SLEEP_GOAL_MIN} onChange={setGoal} step={SLEEP_GOAL_STEP_MIN} unit="min" value={goal} />
          <Text tone="muted" variant="caption">{formatDuration(goal)}</Text>
          <Button block onPress={() => onDone(goal)}>
            Fertig
          </Button>
        </>
      ) : null}
    </View>
  );
}
