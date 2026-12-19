import { View } from "react-native";
import { FintsConnectForm } from "../../types";
import { ConnectFormErrors, connectFormReady } from "../../utils/financeConnectForm";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Lock } from "../ui/icons";
import { Text } from "../ui/Text";

type FintsAccessStepProps = {
  errors: ConnectFormErrors;
  /** What went wrong the last time (wrong PIN, bank not reachable), shown above the button. */
  failure: string | null;
  form: FintsConnectForm;
  onChange: (form: FintsConnectForm) => void;
  onSubmit: () => void;
};

/** Step 1: bank code, FinTS address and the online banking login. The PIN is not shown and not kept after the connection. */
export function FintsAccessStep({ errors, failure, form, onChange, onSubmit }: FintsAccessStepProps) {
  const set = (key: keyof FintsConnectForm) => (value: string) => onChange({ ...form, [key]: value });

  return (
    <View className="gap-5">
      <View className="gap-4">
        <Field autoCorrect={false} error={errors.blz} keyboardType="number-pad" label="Bankleitzahl" maxLength={8} onChangeText={set("blz")} value={form.blz} />
        <Field
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.bankUrl}
          helper="Die FinTS Adresse deiner Sparkasse, du findest sie bei deiner Bank."
          keyboardType="url"
          label="FinTS Adresse"
          onChangeText={set("bankUrl")}
          value={form.bankUrl}
        />
        <Field autoCapitalize="none" autoCorrect={false} error={errors.loginName} label="Anmeldename" onChangeText={set("loginName")} value={form.loginName} />
        <Field autoCapitalize="none" autoCorrect={false} label="PIN" onChangeText={set("pin")} secureTextEntry textContentType="password" value={form.pin} />
        <View className="flex-row items-start gap-2">
          <Lock color="currentColor" size={16} />
          <Text className="flex-1" tone="muted" variant="bodyS">
            Die PIN liegt verschlüsselt auf deinem Server, damit der Abruf im Hintergrund läuft. Sie wird nie angezeigt und kann keine Überweisung auslösen, dafür fehlt die TAN.
          </Text>
        </View>
      </View>
      {failure ? (
        <Text accessibilityLiveRegion="polite" tone="danger" variant="bodyS">
          {failure}
        </Text>
      ) : null}
      <Button disabled={!connectFormReady(form)} onPress={onSubmit}>
        Weiter
      </Button>
    </View>
  );
}
