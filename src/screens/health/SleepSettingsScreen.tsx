import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { RadioList, RadioOption } from "../../components/ui/RadioList";
import { FileText, History } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Stepper } from "../../components/ui/Stepper";
import { Text } from "../../components/ui/Text";
import { requestSleepPermission } from "../../health/healthConnect";
import { useUpdateNutritionProfile } from "../../hooks/useNutritionProfile";
import { useSleepFileImport, useSleepHistoryImport, useSleepSettings, useSleepSyncNow, useUsageAccess } from "../../hooks/useSleep";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { showAlert } from "../../store/alert.store";
import { SleepSourceMode } from "../../types";
import { formatDuration, LATENCY_MAX_MIN, LATENCY_STEP_MIN, SLEEP_GOAL_MAX, SLEEP_GOAL_MIN, SLEEP_GOAL_STEP_MIN } from "../../utils/sleep";

const LATENCIES = Array.from({ length: LATENCY_MAX_MIN / LATENCY_STEP_MIN + 1 }, (_, index) => index * LATENCY_STEP_MIN);
const SOURCES: RadioOption<SleepSourceMode>[] = [
  { label: "Automatisch", subtitle: "Die Uhr, wenn sie die Nacht in Health Connect schreibt, sonst das Handy", value: "AUTO" },
  { label: "Nur Handy", subtitle: "Aus der Handynutzung berechnet", value: "PHONE" },
  { label: "Nur Uhr", subtitle: "Nur Nächte aus Health Connect, zum Beispiel von einer Galaxy Watch", value: "WATCH" }
];

/** Schlaf Einstellungen: goal, the time it takes to fall asleep, where the sleep comes from and the access to the usage data. */
export function SleepSettingsScreen() {
  const navigation = useHealthNavigation();
  const settings = useSleepSettings();
  const update = useUpdateNutritionProfile();
  const access = useUsageAccess();
  const syncNow = useSleepSyncNow();
  const history = useSleepHistoryImport();
  const file = useSleepFileImport();

  const changeSource = async (source: SleepSourceMode) => {
    update.mutate({ sleepSource: source });
    if (source !== "PHONE" && !(await requestSleepPermission())) {
      showAlert("Health Connect", "Ohne die Erlaubnis für Schlaf kann die App keine Nächte von der Uhr lesen. Du kannst sie in Health Connect jederzeit erteilen.", undefined, { tone: "info" });
    }
    void syncNow();
  };

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} title="Schlaf Einstellungen" />
      <View className="gap-2">
        <Text tone="muted" variant="caption">Schlafziel</Text>
        <Stepper accessibilityLabel="Schlafziel in Minuten" max={SLEEP_GOAL_MAX} min={SLEEP_GOAL_MIN} onChange={(sleepGoalMin) => update.mutate({ sleepGoalMin })} step={SLEEP_GOAL_STEP_MIN} unit="min" value={settings.goalMin} />
        <Text tone="muted" variant="caption">{formatDuration(settings.goalMin)}</Text>
      </View>
      <View className="gap-2">
        <Text tone="muted" variant="caption">Einschlafzeit, wird von einer Handynacht abgezogen</Text>
        <ChipRow>
          {LATENCIES.map((minutes) => (
            <Chip active={minutes === settings.latencyMin} key={minutes} label={minutes === 0 ? "Keine" : `${minutes} min`} onPress={() => update.mutate({ sleepLatencyMin: minutes })} />
          ))}
        </ChipRow>
        <Text tone="muted" variant="caption">Korrigierst du die Einschlafzeit zweimal gleich, stellt die App sie von selbst ein.</Text>
      </View>
      <View className="gap-2">
        <Text tone="muted" variant="caption">Quelle</Text>
        <RadioList onChange={(source) => void changeSource(source)} options={SOURCES} value={settings.source} />
        <Text tone="muted" variant="caption">Samsung Health schreibt den Schlaf nach Health Connect, wenn du es dort unter Einstellungen, Health Connect für Schlaf erlaubst. Mit Handy und Uhr zusammen vergleicht die App beide Nächte und stellt die Einschlafzeit selbst ein.</Text>
      </View>
      <ListGroup>
        <ListRow
          chevron
          icon={History}
          iconTone="night"
          onPress={history.running ? undefined : () => void history.run()}
          subtitle={history.running ? "Wird geholt" : "Die Nächte der letzten 30 Tage von Samsung Health, Uhr oder Ring übernehmen"}
          title="Verlauf aus Health Connect holen"
        />
        <ListRow
          chevron
          icon={FileText}
          iconTone="night"
          onPress={file.running ? undefined : () => void file.run()}
          subtitle={file.running ? "Wird gelesen" : "Ältere Nächte aus dem Export von Samsung Health übernehmen"}
          title="Samsung Health Datei einlesen"
        />
      </ListGroup>
      <Text tone="muted" variant="caption">Den Export gibt es in Samsung Health unter Einstellungen, Persönliche Daten herunterladen. Entpacke die ZIP Datei in Eigene Dateien und wähle hier die Datei com.samsung.shealth.sleep mit der Endung .csv. Es werden die Nächte des letzten Jahres übernommen, Korrigiertes bleibt unberührt.</Text>
      <ListGroup>
        <ListRow
          subtitle={!access.available ? "Diese Version kann die Nutzung noch nicht lesen" : access.granted ? "Erlaubt" : "Nicht erlaubt, ohne sie gibt es keine Nächte vom Handy"}
          title="Nutzungsdatenzugriff"
        />
      </ListGroup>
      {access.available && !access.granted ? (
        <Button block onPress={access.openSettings} variant="secondary">
          Einstellungen öffnen
        </Button>
      ) : null}
      <Text tone="muted" variant="caption">Gespeichert werden nur fertige Nächte, dazu die drei meistgenutzten Apps der letzten Stunde vor dem Schlafen. Die einzelnen Zeiten am Handy bleiben auf dem Gerät.</Text>
    </Screen>
  );
}
