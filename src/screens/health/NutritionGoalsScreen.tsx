import { useEffect, useState } from "react";
import { View } from "react-native";
import { GoalResultCard } from "../../components/health/GoalResultCard";
import { HealthConnectSettings } from "../../components/health/HealthConnectSettings";
import { MacroSplit } from "../../components/health/MacroSplit";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { Field } from "../../components/ui/Field";
import { Bell, Scale } from "../../components/ui/icons";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { StateView } from "../../components/ui/StateView";
import { Stepper } from "../../components/ui/Stepper";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useNutritionProfile, useUpdateNutritionProfile } from "../../hooks/useNutritionProfile";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { ActivityLevel, GoalType, NutritionProfile, NutritionSex } from "../../types";
import { parseDecimal } from "../../utils/nutrition";

const SEX_OPTIONS: { label: string; value: NutritionSex }[] = [
  { label: "Mann", value: "MALE" },
  { label: "Frau", value: "FEMALE" }
];
const ACTIVITY_OPTIONS: { label: string; value: ActivityLevel }[] = [
  { label: "Wenig", value: "LOW" },
  { label: "Mäßig", value: "MODERATE" },
  { label: "Hoch", value: "HIGH" },
  { label: "Sehr hoch", value: "VERY_HIGH" }
];
const GOAL_OPTIONS: { label: string; value: GoalType }[] = [
  { label: "Abnehmen", value: "LOSE" },
  { label: "Halten", value: "KEEP" },
  { label: "Zunehmen", value: "GAIN" }
];
const RATES = [0.25, 0.5, 0.75, 1];
const WATER_STEP_ML = 250;

type NumberFieldProps = { label: string; onCommit: (value: number | null) => void; value: number | null };

/** Number input that saves when the keyboard is done, so the profile is not sent on every key. */
function NumberField({ label, onCommit, value }: NumberFieldProps) {
  const [text, setText] = useState(value === null ? "" : String(value));
  useEffect(() => setText(value === null ? "" : String(value)), [value]);

  return <Field keyboardType="decimal-pad" label={label} onChangeText={setText} onEndEditing={() => onCommit(parseDecimal(text))} value={text} />;
}

/** Ziele: body data, goal, the resulting kcal and macros, water goal and the switches. Saves on every change. */
export function NutritionGoalsScreen() {
  const navigation = useHealthNavigation();
  const query = useNutritionProfile();
  const update = useUpdateNutritionProfile();

  if (query.isLoading) return <StateView title="Ziele werden geladen" type="loading" />;
  if (query.isError || !query.data) return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => query.refetch()} title="Ziele konnten nicht geladen werden" type="error" />;

  const { computed, profile } = query.data;
  const save = (patch: Partial<NutritionProfile>) => update.mutate(patch);
  const moving = profile.goal !== "KEEP";

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} title="Ziele" />
      <GoalResultCard computed={computed} overridden={profile.kcalOverride !== null} />

      <SectionTitle>Körperdaten</SectionTitle>
      <Segmented onChange={(sex) => save({ sex })} options={SEX_OPTIONS} value={profile.sex ?? "MALE"} />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <NumberField label="Geburtsjahr" onCommit={(birthYear) => save({ birthYear })} value={profile.birthYear} />
        </View>
        <View className="flex-1">
          <NumberField label="Größe (cm)" onCommit={(heightCm) => save({ heightCm })} value={profile.heightCm} />
        </View>
      </View>
      <ListGroup>
        <ListRow chevron icon={Scale} onPress={() => navigation.navigate("Weight")} subtitle={computed.weightKg === null ? "Noch kein Gewicht" : `${computed.weightKg} kg`} title="Gewicht" />
      </ListGroup>

      <SectionTitle>Aktivität im Alltag</SectionTitle>
      <Segmented onChange={(activity) => save({ activity })} options={ACTIVITY_OPTIONS} value={profile.activity} />

      <SectionTitle>Ziel</SectionTitle>
      <Segmented onChange={(goal) => save({ goal })} options={GOAL_OPTIONS} value={profile.goal} />
      {moving ? (
        <>
          <Text tone="muted" variant="bodyS">Tempo pro Woche</Text>
          <ChipRow>
            {RATES.map((rate) => (
              <Chip active={profile.weeklyRateKg === rate} key={rate} label={`${String(rate).replace(".", ",")} kg`} onPress={() => save({ weeklyRateKg: rate })} />
            ))}
          </ChipRow>
          <NumberField label="Zielgewicht (kg)" onCommit={(targetWeightKg) => save({ targetWeightKg })} value={profile.targetWeightKg} />
        </>
      ) : null}
      <NumberField label="Eigenes Kalorienziel (leer lassen für berechnet)" onCommit={(kcalOverride) => save({ kcalOverride })} value={profile.kcalOverride} />

      <SectionTitle>Nährstoffverteilung</SectionTitle>
      <MacroSplit onSave={save} saving={update.isPending} value={{ carbsPct: profile.carbsPct, fatPct: profile.fatPct, proteinPct: profile.proteinPct }} />

      <SectionTitle>Wasser</SectionTitle>
      <Stepper accessibilityLabel="Wasserziel in Milliliter" min={WATER_STEP_ML} onChange={(waterGoalMl) => save({ waterGoalMl })} step={WATER_STEP_ML} unit="ml" value={profile.waterGoalMl} />
      <ListGroup>
        <ListRow right={<Switch accessibilityLabel="An heißen Tagen mehr Wasser" onChange={(hotDayBonus) => save({ hotDayBonus })} value={profile.hotDayBonus} />} subtitle="Ab 28 Grad kommen 500 ml dazu" title="Heiße Tage" />
        <ListRow right={<Switch accessibilityLabel="Aktivität zum Ziel zählen" onChange={(addActivityKcal) => save({ addActivityKcal })} value={profile.addActivityKcal} />} subtitle="Verbrannte Kalorien aus Health Connect" title="Aktivität zählt mit" />
      </ListGroup>
      <HealthConnectSettings />
      <ListGroup>
        <ListRow chevron icon={Bell} onPress={() => navigation.navigate("HealthReminders")} title="Erinnerungen" />
      </ListGroup>
      <Button block onPress={() => navigation.goBack()} variant="secondary">Fertig</Button>
    </Screen>
  );
}
