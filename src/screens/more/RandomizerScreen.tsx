import { Pressable, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { RandomizerChoices } from "../../components/randomizer/RandomizerChoices";
import { RandomizerResult } from "../../components/randomizer/RandomizerResult";
import { Button } from "../../components/ui/Button";
import { Coins, Dices, RotateCcw } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { useTokens } from "../../theme/useTokens";
import { modeOptions, useRandomizerScreen } from "./useRandomizerScreen";

export function RandomizerScreen({ navigation }: { navigation: { goBack(): void } }) {
  const tokens = useTokens();
  const screen = useRandomizerScreen();
  const { canRoll, choices, isRolling, mode, pulse, reset, result, reveal, roll, setMode, spin } = screen;

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} title="Randomizer" />

      <Segmented onChange={setMode} options={[...modeOptions]} value={mode} />

      <RandomizerResult choiceCount={choices.length} mode={mode} pulse={pulse} reveal={reveal} result={result} spin={spin} />

      {mode === "choices" ? <RandomizerChoices screen={screen} /> : null}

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
