import { useState } from "react";
import { View } from "react-native";
import { useCocPlayerCheck, useSaveCocPlayer } from "../../hooks/useCoc";
import { useTokens } from "../../theme/useTokens";
import { normalizeTag } from "../../utils/coc";
import { cocErrorMessage } from "../../utils/cocErrors";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Check, Swords } from "../ui/icons";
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

  return (
    <View className="gap-4">
      <View className="gap-1.5 rounded-lg bg-tag-amber p-5">
        <Swords color={tokens.tagAmberText} size={28} />
        <Text className="mt-2 text-tag-amber-text" variant="h3">
          Verbinde deinen Account
        </Text>
        <Text className="text-tag-amber-text" variant="bodyS">
          Deinen Spieler Tag findest du im Spiel unter deinem Profil, direkt unter dem Namen.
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
        <View accessibilityLabel={`Gefunden: ${player.name}, ${player.clan?.name ?? "kein Clan"}, Rathaus ${player.townHallLevel}`} accessible className="flex-row items-center gap-3 rounded-md border border-line bg-surface px-3.5 py-3">
          <View className="size-11 items-center justify-center rounded-sm bg-tag-amber">
            <Text className="text-tag-amber-text" tabular variant="h5">
              {player.townHallLevel}
            </Text>
          </View>
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} variant="h6">
              {player.name}
            </Text>
            <Text numberOfLines={1} tone="muted" variant="caption">
              {player.clan?.name ?? "Kein Clan"}, Rathaus {player.townHallLevel}
            </Text>
          </View>
          <Check color={tokens.successText} size={22} />
        </View>
      ) : null}

      {player ? (
        <View className="gap-2">
          <Button block onPress={() => save(player)}>
            Speichern
          </Button>
          <Button block onPress={() => check.mutate(tag ?? "")} variant="ghost">
            Erneut prüfen
          </Button>
        </View>
      ) : (
        <Button block disabled={!tag} loading={check.isPending} onPress={() => check.mutate(tag ?? "")}>
          Prüfen
        </Button>
      )}
    </View>
  );
}
