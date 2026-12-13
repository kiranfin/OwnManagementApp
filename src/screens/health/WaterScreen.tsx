import { useState } from "react";
import { Pressable, View } from "react-native";
import { WaterGlass } from "../../components/health/WaterGlass";
import { Screen } from "../../components/layout/Screen";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Droplet, RotateCcw, X } from "../../components/ui/icons";
import { ListGroup } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { Toast } from "../../components/ui/Toast";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useNutritionActions } from "../../hooks/useNutritionActions";
import { useNutritionDay, useWaterGoal } from "../../hooks/useNutritionDay";
import { useWaterShortcut } from "../../hooks/useWaterShortcut";
import { useHealthNavigation, useHealthRoute } from "../../navigation/healthRoutes";
import { useTokens } from "../../theme/useTokens";
import { DrinkKind } from "../../types";
import { DRINK_KINDS, DRINK_LABELS, formatNumber, WATER_SIZES } from "../../utils/nutrition";
import { formatDayTitle, relativeDayLabel, todayDay } from "../../utils/nutritionDay";

/** Wasser: the glass, the kind of drink, four sizes to add and the list of the day. */
export function WaterScreen() {
  const tokens = useTokens();
  const navigation = useHealthNavigation();
  const today = todayDay();
  const day = useHealthRoute<"Water">().params?.day ?? today;
  const query = useNutritionDay(day);
  const goal = useWaterGoal(day, query.data?.goal.waterMl, query.data?.goal.hotDayBonus);
  const actions = useNutritionActions();
  const shortcut = useWaterShortcut();
  const [kind, setKind] = useState<DrinkKind>("WATER");
  const hint = DRINK_KINDS.find((drink) => drink.kind === kind)?.hint;
  const data = query.data;

  return (
    <Screen onRefresh={() => query.refetch()}>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle={`${relativeDayLabel(day, today)}, ${formatDayTitle(day)}`} title="Wasser" />
      {query.isError ? <StateView actionLabel="Erneut versuchen" message={query.error.message} onAction={() => query.refetch()} title="Wasser konnte nicht geladen werden" type="error" /> : null}
      {data ? (
        <>
          <View className="items-center py-2">
            <WaterGlass goalMl={goal ?? data.goal.waterMl} ml={data.water.totalMl} />
          </View>
          <ChipRow>
            {DRINK_KINDS.map((drink) => (
              <Chip active={drink.kind === kind} key={drink.kind} label={drink.label} onPress={() => setKind(drink.kind)} />
            ))}
          </ChipRow>
          {hint ? <Text tone="muted" variant="bodyS">{hint}</Text> : null}
          <View className="flex-row gap-2">
            {WATER_SIZES.map((size) => (
              <Pressable
                accessibilityLabel={`${size.label}, ${size.ml} ml hinzufügen`}
                accessibilityRole="button"
                className="min-h-16 flex-1 items-center justify-center rounded-md bg-tag-blue active:opacity-70"
                key={size.ml}
                onPress={() => void actions.addWater(day, size.ml, kind)}
              >
                <Text className="text-tag-blue-text" variant="labelS">{size.label}</Text>
                <Text className="text-tag-blue-text" tabular variant="caption">{`${size.ml} ml`}</Text>
              </Pressable>
            ))}
          </View>
          <SectionTitle>Heute getrunken</SectionTitle>
          {data.water.entries.length === 0 ? (
            <StateView icon={Droplet} message="Tippe oben auf eine Größe, um etwas einzutragen." title="Noch nichts getrunken" />
          ) : (
            <ListGroup>
              {[...data.water.entries].reverse().map((entry) => (
                <View className="min-h-14 flex-row items-center pl-4" key={entry.id}>
                  <View className="min-w-0 flex-1">
                    <Text variant="body">{DRINK_LABELS[entry.kind]}</Text>
                    <Text tabular tone="muted" variant="bodyS">{new Date(entry.createdAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</Text>
                  </View>
                  <Text tabular tone="soft" variant="labelS">{`${formatNumber(entry.ml)} ml`}</Text>
                  <Pressable accessibilityLabel={`${DRINK_LABELS[entry.kind]}, ${entry.ml} ml löschen`} accessibilityRole="button" className="size-11 items-center justify-center" onPress={() => void actions.removeWater(entry)}>
                    <X color={tokens.inkMuted} size={18} />
                  </Pressable>
                </View>
              ))}
            </ListGroup>
          )}
        </>
      ) : null}
      <Toast actionIcon={RotateCcw} actionLabel="Rückgängig" onAction={shortcut.undo} onHide={shortcut.hide} toast={shortcut.toast} />
    </Screen>
  );
}
