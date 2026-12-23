import { useState } from "react";
import { View } from "react-native";
import { useLecturesActions } from "../../hooks/useLecturesActions";
import { userErrorMessage } from "../../utils/errors";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";

/**
 * Address and read key of the Study server. The key lives in this form only: it is sent once and is gone with the
 * screen, the backend keeps it.
 */
export function LectureConnectForm({ onConnected }: { onConnected?: () => void }) {
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");
  const { connect } = useLecturesActions();
  const ready = url.trim().length > 0 && key.trim().length > 0;

  const submit = () => {
    if (!ready || connect.isPending) return;
    connect.mutate(
      { key: key.trim(), url: url.trim() },
      {
        onSuccess: () => {
          setKey("");
          onConnected?.();
        }
      }
    );
  };

  return (
    <View className="gap-4">
      <Field
        autoCapitalize="none"
        autoCorrect={false}
        helper="Dieselbe Adresse wie in der KiranfinStudy App."
        keyboardType="url"
        label="Adresse des Study Servers"
        onChangeText={setUrl}
        placeholder="https://..."
        value={url}
      />
      <Field
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        error={connect.error ? userErrorMessage(connect.error) : undefined}
        helper="Steht auf dem Server in der .env. Er darf nur lesen und bleibt im Backend."
        label="Leseschlüssel"
        onChangeText={setKey}
        onSubmitEditing={submit}
        secureTextEntry
        textContentType="none"
        value={key}
      />
      <Button disabled={!ready} loading={connect.isPending} onPress={submit}>
        Verbinden
      </Button>
    </View>
  );
}
