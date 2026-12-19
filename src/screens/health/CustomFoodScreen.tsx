import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { FoodInput } from "../../api/nutrition.api";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useCustomFoods } from "../../hooks/useFoodLists";
import { useFoodActions } from "../../hooks/useFoodActions";
import { useHealthNavigation, useHealthRoute } from "../../navigation/healthRoutes";
import { Food, FoodUnit } from "../../types";
import { parseDecimal } from "../../utils/nutrition";

type Portion = { amount: string; label: string };

const UNITS: { label: string; value: FoodUnit }[] = [
  { label: "Gramm", value: "G" },
  { label: "Milliliter", value: "ML" }
];

const text = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value).replace(".", ","));

/** Builds the request, or the German reason why the form cannot be saved yet. */
function toInput(form: Record<"name" | "brand" | "kcal" | "protein" | "carbs" | "fat" | "sugar" | "fiber" | "salt", string>, unit: FoodUnit, portions: Portion[], barcode?: string): FoodInput | string {
  if (!form.name.trim()) return "Gib dem Lebensmittel einen Namen.";
  const required = { carbs: parseDecimal(form.carbs), fat: parseDecimal(form.fat), kcal: parseDecimal(form.kcal), protein: parseDecimal(form.protein) };
  if (Object.values(required).some((value) => value === null || value < 0)) return "Kalorien, Eiweiß, Kohlenhydrate und Fett pro 100 brauchen eine Zahl.";
  const optional = (value: string) => parseDecimal(value) ?? undefined;
  const filled = portions.filter((portion) => portion.label.trim() || portion.amount.trim());
  const parsed = filled.map((portion) => ({ amount: parseDecimal(portion.amount), label: portion.label.trim() }));
  if (parsed.some((portion) => !portion.label || !portion.amount || portion.amount <= 0)) return "Jede Portion braucht einen Namen und eine Menge.";
  return {
    barcode,
    brand: form.brand.trim() || undefined,
    carbs: required.carbs ?? 0,
    fat: required.fat ?? 0,
    fiber: optional(form.fiber),
    kcal: required.kcal ?? 0,
    name: form.name.trim(),
    portions: parsed.map((portion) => ({ amount: portion.amount ?? 0, label: portion.label })),
    protein: required.protein ?? 0,
    salt: optional(form.salt),
    sugar: optional(form.sugar),
    unit
  };
}

function initialForm(food: Food | undefined, name: string | undefined) {
  return {
    brand: food?.brand ?? "",
    carbs: text(food?.carbs),
    fat: text(food?.fat),
    fiber: text(food?.fiber),
    kcal: text(food?.kcal),
    name: food?.name ?? name ?? "",
    protein: text(food?.protein),
    salt: text(food?.salt),
    sugar: text(food?.sugar)
  };
}

function Numbers({ fields, onChange }: { fields: { key: keyof ReturnType<typeof initialForm>; label: string; value: string }[]; onChange: (key: keyof ReturnType<typeof initialForm>, value: string) => void }) {
  return (
    <View className="flex-row flex-wrap gap-3">
      {fields.map((field) => (
        <View className="min-w-[44%] flex-1" key={field.key}>
          <Field keyboardType="decimal-pad" label={field.label} onChangeText={(value) => onChange(field.key, value)} value={field.value} />
        </View>
      ))}
    </View>
  );
}

/** Create or edit an own food: values per 100 g or ml, optional extras and portions. */
export function CustomFoodScreen() {
  const navigation = useHealthNavigation();
  const params = useHealthRoute<"CustomFood">().params;
  const custom = useCustomFoods();
  const actions = useFoodActions();
  const editing = custom.data?.find((food) => food.id === params?.foodId);
  const [form, setForm] = useState(() => initialForm(editing, params?.name));
  const [unit, setUnit] = useState<FoodUnit>(editing?.unit ?? "G");
  const [portions, setPortions] = useState<Portion[]>(() => (editing?.portions ?? []).map((portion) => ({ amount: text(portion.amount), label: portion.label })));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    const input = toInput(form, unit, portions, editing?.barcode ?? params?.barcode);
    if (typeof input === "string") {
      setError(input);
      return;
    }
    setError(null);
    setSaving(true);
    const saved = editing?.id ? await actions.updateFood(editing.id, input) : await actions.createFood(input);
    setSaving(false);
    if (saved) navigation.goBack();
  };

  const remove = () => {
    const id = editing?.id;
    if (!id) return;
    showAlert("Lebensmittel löschen?", "Bereits eingetragene Mahlzeiten bleiben unverändert.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => void actions.removeFood(id).then((result) => result !== null && navigation.goBack()), style: "destructive", text: "Löschen" }
    ]);
  };

  const per = unit === "ML" ? "100 ml" : "100 g";

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} title={editing ? "Lebensmittel bearbeiten" : "Eigenes Lebensmittel"} />
      <Field label="Name" onChangeText={(value) => set("name", value)} value={form.name} />
      <Field label="Marke (optional)" onChangeText={(value) => set("brand", value)} value={form.brand} />
      <Segmented onChange={setUnit} options={UNITS} value={unit} />
      <SectionTitle>{`Werte pro ${per}`}</SectionTitle>
      <Numbers
        fields={[
          { key: "kcal", label: "Kalorien (kcal)", value: form.kcal },
          { key: "protein", label: "Eiweiß (g)", value: form.protein },
          { key: "carbs", label: "Kohlenhydrate (g)", value: form.carbs },
          { key: "fat", label: "Fett (g)", value: form.fat },
          { key: "sugar", label: "Zucker (g, optional)", value: form.sugar },
          { key: "fiber", label: "Ballaststoffe (g, optional)", value: form.fiber },
          { key: "salt", label: "Salz (g, optional)", value: form.salt }
        ]}
        onChange={set}
      />
      <SectionTitle>Portionen</SectionTitle>
      {portions.map((portion, index) => (
        <View className="flex-row items-end gap-2" key={index}>
          <View className="flex-[2]">
            <Field label="Name" onChangeText={(value) => setPortions((list) => list.map((item, at) => (at === index ? { ...item, label: value } : item)))} placeholder="Scheibe" value={portion.label} />
          </View>
          <View className="flex-1">
            <Field keyboardType="decimal-pad" label={unit === "ML" ? "ml" : "Gramm"} onChangeText={(value) => setPortions((list) => list.map((item, at) => (at === index ? { ...item, amount: value } : item)))} value={portion.amount} />
          </View>
          <Button onPress={() => setPortions((list) => list.filter((_, at) => at !== index))} variant="ghost">Weg</Button>
        </View>
      ))}
      <Button onPress={() => setPortions((list) => [...list, { amount: "", label: "" }])} variant="secondary">Portion hinzufügen</Button>
      {error ? <Text accessibilityRole="alert" tone="danger" variant="bodyS">{error}</Text> : null}
      <Button block loading={saving} onPress={() => void save()}>Speichern</Button>
      {editing ? <Button block onPress={remove} variant="danger-text">Lebensmittel löschen</Button> : null}
    </Screen>
  );
}
