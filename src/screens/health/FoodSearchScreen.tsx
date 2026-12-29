import { useRef, useState } from "react";
import { Platform, View } from "react-native";
import { ComboRow, FoodRow } from "../../components/health/FoodRow";
import { FoodAmountSheet } from "../../components/health/FoodAmountSheet";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { IconButton } from "../../components/ui/IconButton";
import { Plus, ScanBarcode } from "../../components/ui/icons";
import { ListGroup } from "../../components/ui/ListGroup";
import { SearchField } from "../../components/ui/SearchField";
import { Segmented } from "../../components/ui/Segmented";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useCombos, useCustomFoods, useFavoriteFoods, useRecentFoods } from "../../hooks/useFoodLists";
import { useFoodSearch } from "../../hooks/useFoodSearch";
import { useNutritionActions } from "../../hooks/useNutritionActions";
import { showToast } from "../../store/toast.store";
import { useHealthNavigation, useHealthRoute } from "../../navigation/healthRoutes";
import { Combo, Food, Meal } from "../../types";
import { MEAL_META, MEAL_SEGMENTS, quickAmount } from "../../utils/nutrition";

type ListKind = "recent" | "favorites" | "custom" | "combos";

const LIST_CHIPS: { label: string; value: ListKind }[] = [
  { label: "Zuletzt", value: "recent" },
  { label: "Favoriten", value: "favorites" },
  { label: "Eigene", value: "custom" },
  { label: "Kombis", value: "combos" }
];

const EMPTY_TEXT: Record<ListKind, string> = {
  combos: "Lege eine Kombi an, zum Beispiel dein Standardfrühstück.",
  custom: "Eigene Lebensmittel erscheinen hier.",
  favorites: "Tippe in der Mengenansicht auf den Stern, dann liegt das Lebensmittel hier.",
  recent: "Was du einträgst, erscheint hier."
};

type Selected = { food: Food; lastAmount?: number };

/** Food search for a day and meal: recent, favorites, own foods and combos, or a text search over own, basic and Open Food Facts foods. */
export function FoodSearchScreen() {
  const navigation = useHealthNavigation();
  const { day, meal: initialMeal } = useHealthRoute<"FoodSearch">().params;
  const [meal, setMeal] = useState<Meal>(initialMeal);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<ListKind>("recent");
  const [selected, setSelected] = useState<Selected | null>(null);
  // A toast for an entry added from the amount sheet waits here until the sheet has slid out (it would flicker behind it).
  const queuedToast = useRef<string | null>(null);
  const sheetBusy = useRef(false);
  const actions = useNutritionActions();
  const search = useFoodSearch(text);
  const recent = useRecentFoods();
  const favorites = useFavoriteFoods();
  const custom = useCustomFoods();
  const combos = useCombos();

  const added = (name: string, target: Meal) => {
    const text = `${name} ${MEAL_META[target].toLabel} hinzugefügt`;
    if (sheetBusy.current) queuedToast.current = text;
    else showToast({ text, tone: "success" });
  };

  // The toast comes as soon as the entry shows in the diary. A failure rolls it back with an alert.
  const quickAdd = (food: Food, lastAmount?: number, lastPortionLabel?: string | null) =>
    actions.addEntry(food, { day, meal, onShown: () => added(food.name, meal), ...quickAmount(food, lastAmount, lastPortionLabel) });

  // A combo is logged by the backend, so the toast comes with the tap. The ids keep a second tap from logging it twice.
  const [loggingCombos, setLoggingCombos] = useState<ReadonlySet<string>>(new Set());
  const logging = useRef(new Set<string>());
  const addCombo = async (combo: Combo) => {
    if (logging.current.has(combo.id)) return;
    logging.current.add(combo.id);
    setLoggingCombos(new Set(logging.current));
    added(combo.name, meal);
    try {
      await actions.logCombo(combo.id, day, meal);
    } finally {
      logging.current.delete(combo.id);
      setLoggingCombos(new Set(logging.current));
    }
  };

  const openAmount = (next: Selected) => {
    sheetBusy.current = true;
    setSelected(next);
  };

  const searching = search.active || search.pending;
  const foodRows = (foods: Food[], lastAmounts?: Map<string, number>) =>
    foods.map((food) => <FoodRow food={food} key={food.id ?? food.offCode ?? food.name} lastAmount={lastAmounts?.get(food.id ?? "")} onAdd={() => void quickAdd(food, lastAmounts?.get(food.id ?? ""))} onOpen={() => openAmount({ food, lastAmount: lastAmounts?.get(food.id ?? "") })} />);

  const list = () => {
    if (searching) {
      if (search.isLoading || search.pending) return <SkeletonRows count={5} />;
      if (search.isError) return <StateView actionLabel="Erneut versuchen" message={search.error.message} onAction={() => search.refetch()} title="Suche fehlgeschlagen" type="error" />;
      return (
        <>
          {search.offError ? <Text tone="warning" variant="bodyS">{search.offError}</Text> : null}
          {search.items.length === 0 ? <StateView message="Prüfe die Schreibweise oder lege ein eigenes Lebensmittel an." title="Nichts gefunden" /> : <ListGroup>{foodRows(search.items)}</ListGroup>}
          {search.hasNextPage ? <Button loading={search.isFetchingNextPage} onPress={() => void search.fetchNextPage()} variant="secondary">Mehr laden</Button> : null}
          <Text tone="muted" variant="caption">Daten von Open Food Facts</Text>
        </>
      );
    }
    const source = { combos, custom, favorites, recent }[kind];
    if (source.isLoading) return <SkeletonRows count={4} />;
    if (source.isError) return <StateView actionLabel="Erneut versuchen" message={source.error.message} onAction={() => source.refetch()} title="Liste konnte nicht geladen werden" type="error" />;
    if (!source.data?.length) return <StateView message={EMPTY_TEXT[kind]} title="Noch leer" />;
    if (kind === "combos") {
      return <ListGroup>{(source.data as Combo[]).map((combo) => <ComboRow adding={loggingCombos.has(combo.id)} combo={combo} key={combo.id} onAdd={() => void addCombo(combo)} onOpen={() => navigation.navigate("Combo", { comboId: combo.id })} />)}</ListGroup>;
    }
    if (kind === "recent") {
      const entries = recent.data ?? [];
      const amounts = new Map(entries.map((entry) => [entry.food.id ?? "", entry.lastAmount]));
      return <ListGroup>{foodRows(entries.map((entry) => entry.food), amounts)}</ListGroup>;
    }
    return <ListGroup>{foodRows(source.data as Food[])}</ListGroup>;
  };

  return (
    <View className="flex-1">
      <Screen>
        <ScreenHeader actions={Platform.OS === "web" ? null : <IconButton accessibilityLabel="Barcode scannen" icon={ScanBarcode} onPress={() => navigation.navigate("FoodScan", { day, meal })} />} onBack={() => navigation.goBack()} subtitle={MEAL_META[meal].label} title="Lebensmittel" />
        <Segmented onChange={setMeal} options={MEAL_SEGMENTS} value={meal} />
        <SearchField onChangeText={setText} placeholder="Lebensmittel suchen" value={text} />
        {searching ? null : (
          <ChipRow>
            {LIST_CHIPS.map((chip) => (
              <Chip active={kind === chip.value} key={chip.value} label={chip.label} onPress={() => setKind(chip.value)} />
            ))}
          </ChipRow>
        )}
        {list()}
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button block icon={Plus} onPress={() => navigation.navigate("CustomFood", { name: text.trim() || undefined })} variant="secondary">Eigenes Lebensmittel</Button>
          </View>
          <View className="flex-1">
            <Button block icon={Plus} onPress={() => navigation.navigate("Combo")} variant="secondary">Kombi anlegen</Button>
          </View>
        </View>
      </Screen>

      <FoodAmountSheet
        food={selected?.food ?? null}
        lastAmount={selected?.lastAmount}
        meal={meal}
        onAdd={async (food, entry) => {
          setSelected(null);
          await actions.addEntry(food, { day, onShown: () => added(food.name, entry.meal), ...entry });
        }}
        onClose={() => setSelected(null)}
        onClosed={() => {
          sheetBusy.current = false;
          if (queuedToast.current) showToast({ text: queuedToast.current, tone: "success" });
          queuedToast.current = null;
        }}
      />
    </View>
  );
}
