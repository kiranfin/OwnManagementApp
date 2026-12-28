import { useEffect } from "react";
import { View } from "react-native";
import { BrushConnectCard } from "../../components/health/BrushConnectCard";
import { BrushGoalCard } from "../../components/health/BrushGoalCard";
import { ConnectedBrushCard } from "../../components/health/ConnectedBrushCard";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Text } from "../../components/ui/Text";
import { isToothbrushSupported } from "../../health/toothbrush";
import { useBrushSetup } from "../../hooks/useBrush";
import { useBrushingGoal } from "../../hooks/useBrushing";
import { useUpdateNutritionProfile } from "../../hooks/useNutritionProfile";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { useBrushStore } from "../../store/brush.store";

/** Bürste und Ziel: connecting the toothbrush, reading it and the goal. Board "Bürste und Ziel". */
export function BrushSettingsScreen() {
  const navigation = useHealthNavigation();
  const status = useBrushStore((state) => state.status);
  const fetching = useBrushStore((state) => state.fetching);
  const refresh = useBrushStore((state) => state.refresh);
  const setup = useBrushSetup();
  const goal = useBrushingGoal();
  const update = useUpdateNutritionProfile();
  const supported = isToothbrushSupported();

  // A read in the background changes battery and time without the app noticing.
  useEffect(refresh, [refresh]);

  const subtitle = status ? "Verbunden" : setup.search.phase === "searching" ? "Suche läuft" : setup.search.phase === "found" ? "Eine Bürste gefunden" : "Noch nicht verbunden";

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle={supported ? subtitle : undefined} title="Bürste und Ziel" />
      {!supported ? (
        <Text tone="muted" variant="bodyS">
          Eine Zahnbürste verbinden geht ab Android 12. Putzen kannst du hier von Hand nachtragen.
        </Text>
      ) : status ? (
        <ConnectedBrushCard fetching={fetching} onRead={() => void setup.read()} status={status} />
      ) : (
        <BrushConnectCard onCancel={setup.cancel} onConnect={() => void setup.connect()} onSearch={() => void setup.start()} search={setup.search} />
      )}
      <BrushGoalCard goalSec={goal.goalSec} onChange={(patch) => update.mutate(patch)} perDay={goal.perDay} />
      {status ? (
        <View className="items-center gap-1">
          <Button onPress={setup.unpair} variant="danger-text">
            Bürste trennen
          </Button>
          <Text tone="muted" variant="bodyS">
            Deine bisherigen Einträge bleiben.
          </Text>
        </View>
      ) : null}
    </Screen>
  );
}
