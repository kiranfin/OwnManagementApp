import { useEffect, useRef } from "react";
import { View } from "react-native";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { RandomizerChoices } from "../../components/randomizer/RandomizerChoices";
import { RandomizerResult } from "../../components/randomizer/RandomizerResult";
import { Button } from "../../components/ui/Button";
import { Coins, Dices } from "../../components/ui/icons";
import { Segmented } from "../../components/ui/Segmented";
import { Text } from "../../components/ui/Text";
import { useShellStore } from "../../desktop/shell.store";
import { useScreenFocused } from "../../hooks/useScreenFocused";
import { modeOptions, useRandomizerScreen } from "./useRandomizerScreen";

const PAGE_WIDTH = 1000;
const COLUMNS = { alignItems: "stretch", display: "flex", flexWrap: "wrap", gap: 16 } as const;

/** Keys that already mean something on the element that has the focus. */
const takesSpace = (target: EventTarget | null) => target instanceof HTMLElement && Boolean(target.closest("button, input, textarea, [contenteditable], [role=button]"));

/** Randomizer in the Windows app: the options on the left, the large result beside them. The space bar rolls. */
export function RandomizerScreen() {
  const screen = useRandomizerScreen();
  const { canRoll, choices, isRolling, mode, pulse, reset, result, reveal, roll, setMode, spin } = screen;
  const focused = useScreenFocused();
  const latest = useRef(roll);
  latest.current = roll;

  useEffect(() => {
    if (!focused) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat || takesSpace(event.target) || useShellStore.getState().overlays.length) return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focused]);

  return (
    <Screen columnWidth={PAGE_WIDTH}>
      <PageHeader
        actions={
          <View className="w-64">
            <Segmented onChange={setMode} options={[...modeOptions]} value={mode} />
          </View>
        }
        title="Randomizer"
      />

      <div style={COLUMNS}>
        {mode === "choices" ? (
          <div style={{ flex: "1 1 300px", minWidth: 0 }}>
            <RandomizerChoices screen={screen} />
          </div>
        ) : null}
        <div style={{ flex: "1.6 1 360px", minWidth: 0 }}>
          <View className="min-h-[380px] items-center justify-center gap-4 p-2">
            <View className="w-full max-w-sm">
              <RandomizerResult choiceCount={choices.length} mode={mode} pulse={pulse} reveal={reveal} result={result} spin={spin} />
            </View>
            <View className="flex-row items-center gap-3">
              <Button disabled={!canRoll} icon={mode === "coin" ? Coins : Dices} loading={isRolling} onPress={roll}>
                {mode === "coin" ? "Münze werfen" : "Auslosen"}
              </Button>
              <Button disabled={!result || isRolling} onPress={reset} variant="ghost">
                Zurücksetzen
              </Button>
            </View>
            <Text tone="muted" variant="caption">
              Die Leertaste geht auch
            </Text>
          </View>
        </div>
      </div>
    </Screen>
  );
}
