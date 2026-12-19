import { View } from "react-native";
import { clockText, useSecondsLeft } from "../../hooks/useSecondsLeft";
import { Button } from "../ui/Button";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { Text } from "../ui/Text";

type ApprovalStepProps = {
  /** The text of the bank for this approval, "Kontoinformationen abrufen". Empty while the bank has not asked yet. */
  challenge: string | null;
  /** Moment the bank started to wait, in ms. The approval counts 5 minutes from here. */
  deadline: number | null;
  onCancel: () => void;
};

const BANK_APP = "S-pushTAN";

/** Step 2: the bank waits for the approval in its own app. The app asks every two seconds, nothing to type here. */
export function ApprovalStep({ challenge, deadline, onCancel }: ApprovalStepProps) {
  const seconds = useSecondsLeft(deadline);

  return (
    <View className="items-center gap-5 py-4">
      <LoadingIndicator />
      {challenge === null ? (
        <Text className="text-center" variant="bodyL">
          Verbinde mit der Sparkasse
        </Text>
      ) : (
        <View className="items-center gap-2">
          <Text className="text-center" variant="bodyL">
            {`Öffne die ${BANK_APP} App und gib den Auftrag „${challenge}“ frei.`}
          </Text>
          <Text tabular tone="muted" variant="body">
            {`Warte auf Freigabe, noch ${clockText(seconds)}`}
          </Text>
        </View>
      )}
      <Text className="text-center" tone="muted" variant="bodyS">
        Das ist nur ein Lesezugriff. Die Sparkasse fragt etwa alle 90 Tage noch mal nach.
      </Text>
      <Button onPress={onCancel} variant="outline">
        Abbrechen
      </Button>
    </View>
  );
}
