import { useRef } from "react";
import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Plus, X } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { Input, InputRef } from "../ui/Input";
import { ListGroup } from "../ui/ListGroup";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import type { RandomizerScreenState } from "../../screens/more/useRandomizerScreen";

/** The options to draw from, with the field for a new one. */
export function RandomizerChoices({ screen }: { screen: RandomizerScreenState }) {
  const { addChoice, canRoll, choices, draft, removeChoice, result, setDraft } = screen;
  const tokens = useTokens();
  const choiceInput = useRef<InputRef>(null);

  return (
    <View className="gap-1.5">
      <Text tone="soft" variant="labelS">
        Auswahlmöglichkeiten
      </Text>
      <ListGroup>
        {choices.map((choice, index) => (
          <View className="min-h-14 flex-row items-center gap-3 px-4 py-1.5" key={`${choice}-${index}`}>
            <Text className="flex-1" numberOfLines={1} variant="body">
              {choice}
            </Text>
            {choice === result ? <StatusPill label="Gewählt" tone="accent" /> : null}
            <IconButton accessibilityLabel={`${choice} entfernen`} icon={X} onPress={() => removeChoice(index)} size={18} tone="plain" />
          </View>
        ))}
        <View className="min-h-14 flex-row items-center gap-1 pl-1 pr-4">
          <IconButton
            accessibilityLabel={draft.trim() ? "Option speichern" : "Neue Option"}
            icon={Plus}
            onPress={() => (draft.trim() ? addChoice() : choiceInput.current?.focus())}
            tone="plain"
          />
          <Input
            accessibilityLabel="Option hinzufügen"
            className="h-12 flex-1 text-base text-ink"
            onChangeText={setDraft}
            onSubmitEditing={addChoice}
            placeholder="Option hinzufügen"
            placeholderTextColor={tokens.inkMuted}
            ref={choiceInput}
            returnKeyType="done"
            value={draft}
          />
        </View>
      </ListGroup>
      {!canRoll ? (
        <Text tone="muted" variant="bodyS">
          Mindestens zwei Optionen eintragen.
        </Text>
      ) : null}
    </View>
  );
}
