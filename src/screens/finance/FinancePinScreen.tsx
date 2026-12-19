import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { PinEntry } from "../../components/finance/PinEntry";
import { Button } from "../../components/ui/Button";
import { Check, Fingerprint } from "../../components/ui/icons";
import { IconTile } from "../../components/ui/ListGroup";
import { SafeArea } from "../../components/ui/SafeArea";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Text } from "../../components/ui/Text";
import { useFinanceLockStore } from "../../store/financeLock.store";
import { showAlert } from "../../store/alert.store";
import { biometricsAvailable } from "../../utils/financeBiometrics";
import { haptic } from "../../utils/haptics";
import { erasePinDigit, initialPinSetup, pressPinDigit } from "../../utils/pinSetup";

const MISMATCH = "Die PINs stimmen nicht überein. Bitte noch einmal wiederholen.";

/** Choose or change the PIN: type it, type it again, optionally switch the fingerprint on. */
export function FinancePinScreen() {
  const navigation = useNavigation();
  const { biometric, setBiometric, setPin } = useFinanceLockStore();
  const [state, setState] = useState(initialPinSetup);
  const [canUseBiometrics, setCanUseBiometrics] = useState(false);

  useEffect(() => {
    void biometricsAvailable().then(setCanUseBiometrics);
  }, []);

  useEffect(() => {
    if (state.mismatch) haptic.error();
  }, [state.mismatch]);

  useEffect(() => {
    if (!state.done) return;

    setPin(state.value).catch((error: unknown) => {
      showAlert("PIN konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler");
      setState(initialPinSetup);
    });
    // The PIN is saved once, the moment the repetition matched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.done]);

  if (state.done) {
    return (
      <SafeArea className="flex-1 bg-paper">
        <View className="flex-1 justify-between px-4 pb-6">
          <ScreenHeader title="PIN festlegen" />
          <View className="items-center gap-4">
            <IconTile icon={Check} round size={40} tone="green" />
            <View className="items-center gap-1">
              <Text variant="h3">PIN ist aktiv</Text>
              <Text className="text-center" tone="muted" variant="body">
                Finanzen fragt jetzt nach der PIN, auch nach einer Minute im Hintergrund.
              </Text>
            </View>
            {canUseBiometrics && !biometric ? (
              <Button icon={Fingerprint} onPress={() => setBiometric(true)} variant="secondary">
                Fingerabdruck dazu aktivieren
              </Button>
            ) : null}
          </View>
          <Button block onPress={() => navigation.goBack()}>
            Fertig
          </Button>
        </View>
      </SafeArea>
    );
  }

  return (
    <SafeArea className="flex-1 bg-paper">
      <View className="flex-1 px-4">
        <ScreenHeader onBack={() => navigation.goBack()} title="PIN festlegen" />
        <PinEntry
          message={state.mismatch ? MISMATCH : undefined}
          messageTone="danger"
          onBackspace={() => setState(erasePinDigit)}
          onDigit={(digit) => setState((current) => pressPinDigit(current, digit))}
          state={state.mismatch ? "invalid" : "idle"}
          subtitle={state.step === 1 ? "Wähle vier Ziffern" : "Gib dieselbe PIN noch einmal ein"}
          title={state.step === 1 ? "Neue PIN" : "PIN wiederholen"}
          value={state.value}
        />
      </View>
    </SafeArea>
  );
}
