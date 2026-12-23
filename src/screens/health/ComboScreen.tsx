import { useState } from "react";
import { Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { ComboInput } from "../../api/nutrition.api";
import { FoodAmountSheet } from "../../components/health/FoodAmountSheet";
import { FoodPickerSheet } from "../../components/health/FoodPickerSheet";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { Plus, X } from "../../components/ui/icons";
import { ListGroup } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Stepper } from "../../components/ui/Stepper";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useFoodActions } from "../../hooks/useFoodActions";
import { useCombos } from "../../hooks/useFoodLists";
import { useHealthNavigation, useHealthRoute } from "../../navigation/healthRoutes";
import { useTokens } from "../../theme/useTokens";
import { Food } from "../../types";
import { amountLabel, foodRef, formatKcal, scaleValues } from "../../utils/nutrition";

type Item = { amount: number; food: Food; portionLabel?: string };

const MAX_SERVINGS = 20;

/** Create or edit a combo: ingredients with amounts and the number of servings. Logging one serving divides the totals. */
export function ComboScreen() {
  const tokens = useTokens();
  const navigation = useHealthNavigation();
  const comboId = useHealthRoute<"Combo">().params?.comboId;
  const combos = useCombos();
  const actions = useFoodActions();
  const editing = combos.data?.find((combo) => combo.id === comboId);
  const [name, setName] = useState(editing?.name ?? "");
  const [servings, setServings] = useState(editing?.servings ?? 1);
  const [items, setItems] = useState<Item[]>(() => (editing?.items ?? []).map((item) => ({ amount: item.amount, food: item.food, portionLabel: item.portionLabel ?? undefined })));
  const [picking, setPicking] = useState(false);
  const [chosen, setChosen] = useState<Food | null>(null);
  const [saving, setSaving] = useState(false);

  const totalKcal = items.reduce((sum, item) => sum + scaleValues(item.food, item.amount).kcal, 0);
  const canSave = name.trim().length > 0 && items.length > 0;

  const save = async () => {
    const input: ComboInput = {
      items: items.map((item) => ({ amount: item.amount, portionLabel: item.portionLabel, ...foodRef(item.food) })),
      name: name.trim(),
      servings
    };
    setSaving(true);
    const saved = editing ? await actions.updateCombo(editing.id, input) : await actions.createCombo(input);
    setSaving(false);
    if (saved) navigation.goBack();
  };

  const remove = () => {
    if (!editing) return;
    showAlert("Kombi löschen?", "Bereits eingetragene Mahlzeiten bleiben unverändert.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => void actions.removeCombo(editing.id).then((result) => result !== null && navigation.goBack()), style: "destructive", text: "Löschen" }
    ]);
  };

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} title={editing ? "Kombi bearbeiten" : "Neue Kombi"} />
      <Field label="Name" onChangeText={setName} placeholder="Standardfrühstück" value={name} />
      <SectionTitle>Zutaten</SectionTitle>
      {items.length > 0 ? (
        <ListGroup>
          {items.map((item, index) => (
            <View className="min-h-14 flex-row items-center pl-4" key={`${foodRef(item.food).foodId ?? item.food.offCode}-${index}`}>
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} variant="body">{item.food.name}</Text>
                <Text tabular tone="muted" variant="bodyS">{`${amountLabel({ amount: item.amount, portionLabel: item.portionLabel ?? null, unit: item.food.unit })}, ${formatKcal(scaleValues(item.food, item.amount).kcal)} kcal`}</Text>
              </View>
              <Pressable accessibilityLabel={`${item.food.name} entfernen`} accessibilityRole="button" className="size-11 items-center justify-center" onPress={() => setItems((list) => list.filter((_, at) => at !== index))}>
                <X color={tokens.inkMuted} size={18} />
              </Pressable>
            </View>
          ))}
        </ListGroup>
      ) : (
        <Text tone="muted" variant="body">Füge mindestens eine Zutat hinzu.</Text>
      )}
      <Button icon={Plus} onPress={() => setPicking(true)} variant="secondary">Zutat hinzufügen</Button>
      <SectionTitle>Portionen</SectionTitle>
      <Stepper accessibilityLabel="Portionen" live max={MAX_SERVINGS} min={1} onChange={setServings} value={servings} />
      <Text tabular tone="muted" variant="bodyS">{`${formatKcal(totalKcal)} kcal gesamt, ${formatKcal(totalKcal / servings)} kcal pro Portion`}</Text>
      <Button block disabled={!canSave} loading={saving} onPress={() => void save()}>Speichern</Button>
      {editing ? <Button block onPress={remove} variant="danger-text">Kombi löschen</Button> : null}

      <FoodPickerSheet
        onClose={() => setPicking(false)}
        onPick={(food) => {
          setPicking(false);
          setChosen(food);
        }}
        visible={picking}
      />
      <FoodAmountSheet
        food={chosen}
        meal="LUNCH"
        onAdd={(food, entry) => {
          setChosen(null);
          setItems((list) => [...list, { amount: entry.amount, food, portionLabel: entry.portionLabel }]);
        }}
        onClose={() => setChosen(null)}
        submitLabel="Zutat hinzufügen"
      />
    </Screen>
  );
}
