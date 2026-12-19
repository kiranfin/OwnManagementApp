import { useEffect, useState } from "react";
import { View } from "react-native";
import { useFinanceOverview } from "../../hooks/useFinance";
import { showAlert } from "../../store/alert.store";
import { selectFinanceLocked, useFinanceLockStore } from "../../store/financeLock.store";
import { authenticateWithBiometrics, biometricsAvailable } from "../../utils/financeBiometrics";
import { Fingerprint, KeyRound, Lock } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";

type FinanceSettingsProps = { onChangePin: () => void };

/** The Finanzen group of Einstellungen: the PIN in front of the module, changing it, the fingerprint. Only for people who use the module. */
export function FinanceSettings({ onChangePin }: FinanceSettingsProps) {
  const connected = useFinanceOverview().data?.connections.length ?? 0;
  const { biometric, disable, enabled, setBiometric } = useFinanceLockStore();
  const locked = useFinanceLockStore(selectFinanceLocked);
  const [canUseBiometrics, setCanUseBiometrics] = useState(false);

  useEffect(() => {
    void biometricsAvailable().then(setCanUseBiometrics);
  }, []);

  if (connected === 0 && !enabled) return null;

  const switchPin = (on: boolean) => {
    if (on) return onChangePin();
    // Whoever holds the unlocked phone must not be able to take the PIN away without it.
    if (locked) {
      showAlert("Erst entsperren", "Öffne Finanzen und gib die PIN ein. Danach kannst du sie hier ausschalten.", undefined, { tone: "info" });
      return;
    }
    showAlert("PIN ausschalten?", "Finanzen ist danach ohne Abfrage offen.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => void disable(), style: "destructive", text: "Ausschalten" }
    ]);
  };

  const switchBiometric = async (on: boolean) => {
    if (on && !(await authenticateWithBiometrics())) return;
    setBiometric(on);
  };

  return (
    <View className="gap-2">
      <Text className="px-1" variant="h5">
        Finanzen
      </Text>
      <ListGroup>
        <ListRow
          icon={Lock}
          right={<Switch accessibilityLabel="PIN für Finanzen" onChange={switchPin} value={enabled} />}
          subtitle={enabled ? "An, 4 Ziffern" : "Aus, Finanzen ist ohne Abfrage offen"}
          title="PIN für Finanzen"
        />
        {enabled ? <ListRow chevron icon={KeyRound} onPress={onChangePin} title="PIN ändern" /> : null}
        {enabled && canUseBiometrics ? (
          <ListRow
            icon={Fingerprint}
            right={<Switch accessibilityLabel="Mit Fingerabdruck entsperren" onChange={(on) => void switchBiometric(on)} value={biometric} />}
            subtitle="Die PIN bleibt als Ersatz"
            title="Mit Fingerabdruck entsperren"
          />
        ) : null}
      </ListGroup>
      <Text className="px-1" tone="muted" variant="bodyS">
        Die PIN schützt nur das Modul Finanzen. Nach einer Minute im Hintergrund fragt die App erneut.
      </Text>
    </View>
  );
}
