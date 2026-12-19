import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { useFinanceLockStore } from "../../store/financeLock.store";
import { useSecondsLeft } from "../../hooks/useSecondsLeft";
import { authenticateWithBiometrics, biometricsAvailable } from "../../utils/financeBiometrics";
import { PIN_LENGTH, waitText } from "../../utils/financeLock";
import { haptic } from "../../utils/haptics";
import { SafeArea } from "../ui/SafeArea";
import { Button } from "../ui/Button";
import { ScreenHeader } from "../ui/ScreenHeader";
import { View } from "react-native";
import { ForgotPinDialog } from "./ForgotPinDialog";
import { PinEntry } from "./PinEntry";

/** How long the red boxes of a wrong PIN stay before the boxes are emptied. */
const WRONG_SHOW_MS = 600;

/** The PIN page in front of the Finanzen screens: four boxes, the pad, the fingerprint key and "PIN vergessen". */
export function FinanceUnlockScreen() {
  const navigation = useNavigation<{ goBack: () => void; navigate: (route: "FinancePin") => void }>();
  const { biometric, lockedUntil, tryPin, unlock } = useFinanceLockStore();
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [canUseBiometrics, setCanUseBiometrics] = useState(false);
  const waitSeconds = useSecondsLeft(lockedUntil > 0 ? lockedUntil : null);
  const waiting = waitSeconds > 0;

  const askBiometrics = useCallback(async () => {
    if (await authenticateWithBiometrics()) unlock();
  }, [unlock]);

  useEffect(() => {
    if (!biometric) return;

    void biometricsAvailable().then((available) => {
      setCanUseBiometrics(available);
      if (available) void askBiometrics();
    });
  }, [askBiometrics, biometric]);

  const submit = async (pin: string) => {
    const result = await tryPin(pin);
    if (result === "ok") return;

    haptic.error();
    setWrong(result === "wrong");
    setTimeout(() => {
      setWrong(false);
      setValue("");
    }, WRONG_SHOW_MS);
  };

  const press = (digit: string) => {
    if (waiting || wrong || value.length >= PIN_LENGTH) return;
    const next = value + digit;
    setValue(next);
    if (next.length === PIN_LENGTH) void submit(next);
  };

  const message = waiting ? `Zu viele Versuche. Bitte warte ${waitText(waitSeconds)}.` : wrong ? "Falsche PIN" : undefined;

  return (
    <SafeArea className="flex-1 bg-paper">
      <View className="flex-1 px-4">
        <ScreenHeader onBack={() => navigation.goBack()} title="Finanzen" />
        <PinEntry
          footer={
            <Button onPress={() => setForgot(true)} variant="ghost">
              PIN vergessen
            </Button>
          }
          message={message}
          messageTone={waiting || wrong ? "danger" : "muted"}
          onBackspace={() => setValue((current) => current.slice(0, -1))}
          onBiometric={biometric && canUseBiometrics ? () => void askBiometrics() : undefined}
          onDigit={press}
          padDisabled={waiting}
          state={wrong ? "invalid" : "idle"}
          subtitle={biometric && canUseBiometrics ? "PIN eingeben oder Fingerabdruck nutzen" : "PIN eingeben"}
          title="Finanzen entsperren"
          value={value}
        />
      </View>
      <ForgotPinDialog
        onClose={() => setForgot(false)}
        onVerified={() => {
          setForgot(false);
          unlock();
          navigation.navigate("FinancePin");
        }}
        visible={forgot}
      />
    </SafeArea>
  );
}
