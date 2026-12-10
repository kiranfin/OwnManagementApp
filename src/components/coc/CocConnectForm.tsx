import { useState } from "react";
import { View } from "react-native";
import { useCocPlayerCheck, useSaveCocPlayer } from "../../hooks/useCoc";
import { useTokens } from "../../theme/useTokens";
import { normalizeTag } from "../../utils/coc";
import { cocErrorMessage } from "../../utils/cocErrors";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Field } from "../ui/Field";
import { Check } from "../ui/icons";
import { statusToneColors } from "../ui/StatusPill";
import { Text } from "../ui/Text";

const MIN_TAG_LENGTH = 3;

/**
 * Connect the module to a player: type the tag, "Prüfen" loads the player and shows name and Rathaus so the
 * user can confirm it is the right account, then "Speichern" keeps it.
 */
export function CocConnectForm() {
  const tokens = useTokens();
  const [text, setText] = useState("");
  const check = useCocPlayerCheck();
  const save = useSaveCocPlayer();
  const tag = normalizeTag(text);
  const player = check.data && tag && normalizeTag(check.data.tag) === tag ? check.data : null;
  const invalid = text.trim().replace(/^#/, "").length >= MIN_TAG_LENGTH && !tag;
  const success = statusToneColors("success", tokens);

  return (
    <Card className="gap-4">
      <View className="gap-1">
        <Text variant="h5">Spieler verbinden</Text>
        <Text tone="muted" variant="bodyS">
          Gib deinen Spieler Tag ein. Du findest ihn im Spiel unter deinem Profil.
        </Text>
      </View>

      <Field
        autoCapitalize="characters"
        autoCorrect={false}
        error={invalid ? "Das ist kein gültiger Tag." : check.isError ? cocErrorMessage(check.error) : undefined}
        label="Spieler Tag"
        onChangeText={(value) => {
          setText(value);
          check.reset();
        }}
        placeholder="#2PP0LQY8"
        value={text}
      />

      {player ? (
        <View className="flex-row items-center gap-2 rounded-sm px-3 py-2.5" style={{ backgroundColor: success.background }}>
          <Check color={success.text} size={18} />
          <Text className="flex-1" tone="success" variant="labelS">
            {player.name}, Rathaus {player.townHallLevel}
          </Text>
        </View>
      ) : null}

      {player ? (
        <>
          <Button block onPress={() => save(player)}>
            Speichern
          </Button>
          <Button block onPress={() => check.mutate(tag ?? "")} variant="secondary">
            Erneut prüfen
          </Button>
        </>
      ) : (
        <Button block disabled={!tag} loading={check.isPending} onPress={() => check.mutate(tag ?? "")}>
          Prüfen
        </Button>
      )}
    </Card>
  );
}
