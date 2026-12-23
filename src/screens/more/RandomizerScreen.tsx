import { useRef, useState } from "react";
import { Animated, Easing, Pressable, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { RandomizerResult } from "../../components/randomizer/RandomizerResult";
import { Button } from "../../components/ui/Button";
import { Coins, Dices, Plus, RotateCcw, X } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { Input, InputRef } from "../../components/ui/Input";
import { ListGroup } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { StatusPill } from "../../components/ui/StatusPill";
import { Text } from "../../components/ui/Text";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useTokens } from "../../theme/useTokens";

type RandomizerMode = "coin" | "choices";

const defaultChoices = ["Pizza", "Sushi", "Burger", "Pasta"];
const MIN_CHOICES = 2;

const modeOptions = [
  { icon: Coins, label: "Münze", value: "coin" },
  { icon: Dices, label: "Auswahl", value: "choices" }
] as const;

export function RandomizerScreen({ navigation }: { navigation: { goBack(): void } }) {
  const tokens = useTokens();
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<RandomizerMode>("coin");
  const [choices, setChoices] = useState(defaultChoices);
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const choiceInput = useRef<InputRef>(null);
  const spin = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  const canRoll = mode === "coin" || choices.length >= MIN_CHOICES;

  const addChoice = () => {
    const value = draft.trim();
    if (!value) return;
    setChoices((current) => [...current, value]);
    setDraft("");
  };

  const roll = () => {
    if (!canRoll || isRolling) return;

    setResult(mode === "coin" ? (Math.random() > 0.5 ? "Kopf" : "Zahl") : choices[Math.floor(Math.random() * choices.length)]);

    if (reducedMotion) {
      spin.setValue(1);
      reveal.setValue(1);
      pulse.setValue(1);
      return;
    }

    setIsRolling(true);
    spin.setValue(0);
    reveal.setValue(0.2);
    pulse.setValue(1);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(spin, { duration: mode === "coin" ? 1150 : 950, easing: Easing.out(Easing.cubic), toValue: 1, useNativeDriver: true }),
        Animated.timing(reveal, { duration: 260, easing: Easing.out(Easing.quad), toValue: 1, useNativeDriver: true })
      ]),
      Animated.spring(pulse, { friction: 4, tension: 140, toValue: 1.08, useNativeDriver: true }),
      Animated.spring(pulse, { friction: 5, tension: 120, toValue: 1, useNativeDriver: true })
    ]).start(() => setIsRolling(false));
  };

  const reset = () => {
    if (isRolling) return;
    setResult(null);
    spin.setValue(0);
    reveal.setValue(0);
    pulse.setValue(1);
  };

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} title="Randomizer" />

      <Segmented onChange={setMode} options={[...modeOptions]} value={mode} />

      <RandomizerResult choiceCount={choices.length} mode={mode} pulse={pulse} reveal={reveal} result={result} spin={spin} />

      {mode === "choices" ? (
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
                <IconButton
                  accessibilityLabel={`${choice} entfernen`}
                  icon={X}
                  onPress={() => setChoices((current) => current.filter((_, position) => position !== index))}
                  size={18}
                  tone="plain"
                />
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
      ) : null}

      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Button disabled={!canRoll} icon={mode === "coin" ? Coins : Dices} loading={isRolling} onPress={roll} block>
            {mode === "coin" ? "Münze werfen" : "Auslosen"}
          </Button>
        </View>
        <Pressable
          accessibilityLabel="Zurücksetzen"
          accessibilityRole="button"
          className={`size-12 items-center justify-center rounded-sm bg-surface-sunken ${!result || isRolling ? "opacity-40" : ""}`}
          disabled={!result || isRolling}
          onPress={reset}
        >
          <RotateCcw color={tokens.accentText} size={20} />
        </Pressable>
      </View>
    </Screen>
  );
}
