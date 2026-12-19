import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { showAlert } from "../../store/alert.store";
import { isHealthConnectAvailable, requestHealthPermissions } from "../../health/healthConnect";
import { useHealthConnectStore } from "../../store/healthConnect.store";
import { Footprints, Scale } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";

/** Health Connect switches in Ziele (Android only): steps and active kcal, and weights from the scale. */
export function HealthConnectSettings() {
  const { activity, setActivity, setWeight, weight } = useHealthConnectStore();
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    isHealthConnectAvailable().then(setAvailable);
  }, []);

  if (Platform.OS !== "android") return null;

  const turnOn = async (apply: (value: boolean) => void) => {
    if (await requestHealthPermissions()) {
      apply(true);
      return;
    }
    showAlert("Health Connect", "Ohne Erlaubnis kann die App keine Schritte und kein Gewicht lesen. Du kannst sie in Health Connect jederzeit erteilen.", undefined, { tone: "info" });
  };

  return (
    <>
      <SectionTitle>Health Connect</SectionTitle>
      {available === false ? (
        <Text tone="muted" variant="bodyS">Health Connect ist auf diesem Gerät nicht verfügbar. Installiere oder aktualisiere es im Play Store.</Text>
      ) : (
        <ListGroup>
          <ListRow
            icon={Footprints}
            right={<Switch accessibilityLabel="Schritte und Aktivität übernehmen" onChange={(on) => (on ? void turnOn(setActivity) : setActivity(false))} value={activity} />}
            subtitle="Schritte und verbrannte Kalorien lesen"
            title="Aktivität"
          />
          <ListRow
            icon={Scale}
            right={<Switch accessibilityLabel="Gewicht übernehmen" onChange={(on) => (on ? void turnOn(setWeight) : setWeight(false))} value={weight} />}
            subtitle="Neue Gewichte von deiner Waage übernehmen"
            title="Gewicht"
          />
        </ListGroup>
      )}
    </>
  );
}
