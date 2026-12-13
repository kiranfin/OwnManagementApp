import { useState } from "react";
import { View } from "react-native";
import { useUniActions } from "../../hooks/useUniActions";
import { UniSource } from "../../types";
import { uniSourceName } from "../../utils/uniFeeds";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Field } from "../ui/Field";
import { Text } from "../ui/Text";

const HOW_TO: Record<UniSource, string> = {
  CAMPUS: "Mein Kalender öffnen, Exportieren und Veröffentlichen, Abo Link erzeugen und kopieren.",
  ILIAS: "Kalender öffnen, Abonnieren, den unbegrenzten Link kopieren."
};

type UniFeedFormProps = {
  onCancel?: () => void;
  onDone?: () => void;
  source: UniSource;
  /** Number in the circle when the form is one of the two setup steps. */
  step?: number;
};

/**
 * Pastes one calendar link. The backend checks host and kind, reads the calendar right away and answers with the
 * problem in German ("Das ist kein ILIAS Kalender Link"), which shows under the field. The link is never shown again.
 */
export function UniFeedForm({ onCancel, onDone, source, step }: UniFeedFormProps) {
  const { saveFeed } = useUniActions();
  const [url, setUrl] = useState("");
  const mine = saveFeed.variables?.source === source;
  const saving = saveFeed.isPending && mine;
  const error = saveFeed.isError && mine ? saveFeed.error.message : undefined;

  const submit = () =>
    saveFeed.mutate(
      { source, url: url.trim() },
      {
        onSuccess: () => {
          setUrl("");
          onDone?.();
        }
      }
    );

  return (
    <Card>
      <View className="flex-row items-center gap-2.5">
        {step ? (
          <View className="size-6 items-center justify-center rounded-full bg-accent-soft">
            <Text tone="accent" variant="caption">
              {step}
            </Text>
          </View>
        ) : null}
        <Text variant="h6">{uniSourceName(source)}</Text>
      </View>
      <Text tone="soft" variant="bodyS">
        {HOW_TO[source]}
      </Text>
      <Field
        autoCapitalize="none"
        autoCorrect={false}
        error={error}
        keyboardType="url"
        label="Link einfügen"
        onChangeText={setUrl}
        onSubmitEditing={url.trim() ? submit : undefined}
        placeholder="https://"
        returnKeyType="done"
        value={url}
      />
      <View className="flex-row justify-end gap-2">
        {onCancel ? (
          <Button onPress={onCancel} variant="ghost">
            Abbrechen
          </Button>
        ) : null}
        <Button disabled={!url.trim()} loading={saving} onPress={submit}>
          Speichern
        </Button>
      </View>
    </Card>
  );
}
