import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { WeightChart } from "../../components/health/WeightChart";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { X } from "../../components/ui/icons";
import { ListGroup } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useNutritionProfile } from "../../hooks/useNutritionProfile";
import { useWeight, useWeightActions } from "../../hooks/useWeight";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { useTokens } from "../../theme/useTokens";
import { formatNumber, parseDecimal } from "../../utils/nutrition";
import { formatDayTitle, todayDay } from "../../utils/nutritionDay";
import { estimatedDate, trendLine, weeklyRate } from "../../utils/weightTrend";

const MIN_KG = 20;
const MAX_KG = 400;
const LIST_LIMIT = 30;

/** Gewicht: enter today's weight, the trend line with the weekly change and the estimated day of the target weight. */
export function WeightScreen() {
  const tokens = useTokens();
  const navigation = useHealthNavigation();
  const weight = useWeight();
  const profile = useNutritionProfile();
  const actions = useWeightActions();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const line = useMemo(() => trendLine(weight.data ?? []), [weight.data]);
  const rate = weeklyRate(line);
  const targetKg = profile.data?.profile.targetWeightKg ?? null;
  const reach = targetKg === null ? null : estimatedDate(line, targetKg, rate);
  const last = line[line.length - 1];

  const save = async () => {
    const kg = parseDecimal(text);
    if (kg === null || kg < MIN_KG || kg > MAX_KG) {
      setError(`Gib ein Gewicht zwischen ${MIN_KG} und ${MAX_KG} kg ein.`);
      return;
    }
    setError(null);
    setSaving(true);
    const ok = await actions.save(todayDay(), kg);
    setSaving(false);
    if (ok) setText("");
  };

  const remove = (day: string) =>
    showAlert("Gewicht löschen?", formatDayTitle(day), [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => void actions.remove(day), style: "destructive", text: "Löschen" }
    ]);

  return (
    <Screen onRefresh={() => weight.refetch()}>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle={last ? `Zuletzt ${formatNumber(last.kg, 1)} kg` : undefined} title="Gewicht" />
      <Card>
        <Field error={error ?? undefined} helper="Ein zweiter Wert am selben Tag ersetzt den ersten." keyboardType="decimal-pad" label="Gewicht heute (kg)" onChangeText={setText} onSubmitEditing={() => void save()} value={text} />
        <Button block loading={saving} onPress={() => void save()}>Speichern</Button>
      </Card>

      {weight.isLoading ? <SkeletonRows count={3} /> : null}
      {weight.isError ? <StateView actionLabel="Erneut versuchen" message={weight.error.message} onAction={() => weight.refetch()} title="Gewicht konnte nicht geladen werden" type="error" /> : null}
      {weight.data && line.length === 0 ? <StateView message="Trage dein Gewicht ein, dann siehst du hier deinen Trend." title="Noch kein Gewicht" /> : null}
      {last ? (
        <>
          <Card>
            <WeightChart line={line} targetKg={targetKg} />
            <View className="flex-row gap-4">
              <View className="flex-1">
                <Text tone="muted" variant="caption">Trend</Text>
                <Text tabular variant="h5">{`${formatNumber(last.trend, 1)} kg`}</Text>
              </View>
              <View className="flex-1">
                <Text tone="muted" variant="caption">Pro Woche</Text>
                <Text tabular variant="h5">{rate === null ? "Noch offen" : `${rate > 0 ? "+" : ""}${formatNumber(rate, 1)} kg`}</Text>
              </View>
            </View>
            {targetKg !== null ? (
              <Text tabular tone="muted" variant="bodyS">
                {reach ? `Zielgewicht ${formatNumber(targetKg, 1)} kg, voraussichtlich am ${formatDayTitle(reach)}` : `Zielgewicht ${formatNumber(targetKg, 1)} kg, mit diesem Verlauf nicht absehbar`}
              </Text>
            ) : null}
          </Card>
          <SectionTitle>Letzte Einträge</SectionTitle>
          <ListGroup>
            {[...line].reverse().slice(0, LIST_LIMIT).map((point) => (
              <View className="min-h-14 flex-row items-center pl-4" key={point.day}>
                <Text className="flex-1" variant="body">{formatDayTitle(point.day)}</Text>
                <Text tabular tone="soft" variant="labelS">{`${formatNumber(point.kg, 1)} kg`}</Text>
                <Pressable accessibilityLabel={`Gewicht vom ${formatDayTitle(point.day)} löschen`} accessibilityRole="button" className="size-11 items-center justify-center" onPress={() => remove(point.day)}>
                  <X color={tokens.inkMuted} size={18} />
                </Pressable>
              </View>
            ))}
          </ListGroup>
        </>
      ) : null}
    </Screen>
  );
}
