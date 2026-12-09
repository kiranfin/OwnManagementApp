import { View } from "react-native";
import { NutritionComputed } from "../../types";
import { formatKcal, formatNumber } from "../../utils/nutrition";
import { Text } from "../ui/Text";

const MISSING_LABELS: Record<string, string> = { birthYear: "Geburtsjahr", heightCm: "Größe", sex: "Geschlecht", weight: "Gewicht" };

/** The kcal goal and macro grams the profile results in, or what is still missing to compute one. Board "Ziele". */
export function GoalResultCard({ computed, overridden }: { computed: NutritionComputed; overridden: boolean }) {
  const missing = computed.missing.map((key) => MISSING_LABELS[key] ?? key);
  const { macroGrams } = computed;

  return (
    <View accessibilityLabel="Dein Ziel" className="gap-3 rounded-md bg-tag-red p-4">
      <Text className="text-tag-red-text opacity-80" variant="caption">
        {overridden ? "Dein Ziel (selbst festgelegt)" : "Dein Ziel"}
      </Text>
      <Text className="text-tag-red-text" tabular variant="h2">{`${formatKcal(computed.kcalGoal)} kcal`}</Text>
      <Text className="text-tag-red-text opacity-80" tabular variant="bodyS">
        {`Eiweiß ${formatNumber(macroGrams.protein)} g, Kohlenhydrate ${formatNumber(macroGrams.carbs)} g, Fett ${formatNumber(macroGrams.fat)} g`}
      </Text>
      {computed.tdee !== null && !overridden ? (
        <Text className="text-tag-red-text opacity-80" tabular variant="bodyS">{`Grundumsatz ${formatKcal(computed.bmr ?? 0)} kcal, Tagesbedarf ${formatKcal(computed.tdee)} kcal`}</Text>
      ) : null}
      {missing.length > 0 ? <Text className="text-tag-red-text" variant="bodyS">{`Für ein berechnetes Ziel fehlt noch: ${missing.join(", ")}. Bis dahin gelten 2.000 kcal.`}</Text> : null}
    </View>
  );
}
