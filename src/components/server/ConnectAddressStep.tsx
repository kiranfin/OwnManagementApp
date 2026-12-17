import { useState } from "react";
import { View } from "react-native";
import { useAddressCheck } from "../../hooks/useServerConnect";
import { useTokens } from "../../theme/useTokens";
import { addressKind, addressNote, suggestName } from "../../utils/serverConnect";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Check, Home, AlertCircle } from "../ui/icons";
import { Text } from "../ui/Text";

const MAX_NAME_LENGTH = 60;
const MAX_ADDRESS_LENGTH = 253;

export type ConnectTargetInput = { name: string; address: string };

type ConnectAddressStepProps = {
  initial: ConnectTargetInput | null;
  onSubmit: (target: ConnectTargetInput) => void;
};

/**
 * Step 1: what the server is called and where it is. The name follows the address until the user types their own. The
 * address is checked when the field loses focus (or when the button is pressed first): a domain that points nowhere only
 * warns, "Trotzdem weiter" goes on, since a brand new domain may not be known yet.
 */
export function ConnectAddressStep({ initial, onSubmit }: ConnectAddressStepProps) {
  const tokens = useTokens();
  const { check, checkedAddress, checking, result } = useAddressCheck();
  const [name, setName] = useState(initial?.name ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [nameTouched, setNameTouched] = useState(Boolean(initial?.name));
  const [blurred, setBlurred] = useState(false);

  const trimmed = address.trim();
  const kind = trimmed ? addressKind(trimmed) : null;
  const invalid = kind === "invalid";
  const current = result && checkedAddress === trimmed ? result : null;
  const note = current ? addressNote(current) : null;
  const unresolved = note?.tone === "warning";
  const ready = name.trim().length > 0 && kind !== null && !invalid;
  const noteColor = { home: tokens.accentText, ok: tokens.successText, warning: tokens.warningText }[note?.tone ?? "ok"];

  const changeAddress = (value: string) => {
    setAddress(value);
    if (!nameTouched) setName(suggestName(value));
  };

  const runCheck = () => {
    if (kind && !invalid && checkedAddress !== trimmed) check(trimmed);
  };

  const submit = () => {
    const target = { address: trimmed, name: name.trim() };
    if (current) return onSubmit(target);
    check(trimmed, (answer) => {
      if (answer === null || (answer.kind !== "invalid" && answer.found)) onSubmit(target);
    });
  };

  return (
    <View className="gap-5">
      <View className="gap-4">
        <Field
          autoCapitalize="none"
          label="Name"
          maxLength={MAX_NAME_LENGTH}
          onChangeText={(value) => {
            setName(value);
            setNameTouched(true);
          }}
          placeholder="Zum Beispiel Hetzner Falkenstein"
          value={name}
        />
        <Field
          autoCapitalize="none"
          autoCorrect={false}
          error={invalid && blurred ? "Das ist weder eine IP noch eine Domain" : undefined}
          helper={checking ? "Adresse wird geprüft" : "Zum Beispiel 203.0.113.7 oder server.example.org"}
          keyboardType="url"
          label="IP oder Domain"
          maxLength={MAX_ADDRESS_LENGTH}
          onBlur={() => {
            setBlurred(true);
            runCheck();
          }}
          onChangeText={changeAddress}
          value={address}
        />
        {note ? (
          <View className="flex-row items-start gap-2">
            {note.tone === "warning" ? <AlertCircle color={noteColor} size={16} /> : note.tone === "home" ? <Home color={noteColor} size={16} /> : <Check color={noteColor} size={16} />}
            <Text className="flex-1" tone={note.tone === "warning" ? "warning" : note.tone === "ok" ? "success" : "soft"} variant="bodyS">
              {note.text}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="gap-2.5">
        <Button disabled={!ready || checking} loading={checking} onPress={submit}>
          {unresolved ? "Trotzdem weiter" : "Befehl erstellen"}
        </Button>
        <Text className="text-center" tone="muted" variant="caption">
          Als Nächstes bekommst du einen Befehl für den Server
        </Text>
      </View>
    </View>
  );
}
