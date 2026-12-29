import { HealthScreenState } from "../../screens/health/useHealthScreen";
import { mealEntries } from "../../utils/nutrition";
import { CopyMealSheet } from "./CopyMealSheet";
import { DiaryEntrySheet } from "./DiaryEntrySheet";
import { MealMenuSheet } from "./MealMenuSheet";

/** The sheets of the diary: one entry, the menu of a meal and where to copy a meal. */
export function HealthSheets({ screen }: { screen: HealthScreenState }) {
  const { actions, clear, copyMeal, copyTo, data, menuMeal, openEntry, setCopyMeal, setMenuMeal, setOpenEntry } = screen;

  return (
    <>
      <DiaryEntrySheet
        entry={openEntry}
        onClose={() => setOpenEntry(null)}
        onDelete={(entry) => {
          setOpenEntry(null);
          void actions.removeEntry(entry);
        }}
        onSave={(entry, patch) => {
          setOpenEntry(null);
          void actions.updateEntry(entry, patch);
        }}
      />
      <MealMenuSheet empty={menuMeal ? mealEntries(data, menuMeal).length === 0 : true} meal={menuMeal} onClear={clear} onClose={() => setMenuMeal(null)} onCopy={(meal) => { setMenuMeal(null); setCopyMeal(meal); }} />
      <CopyMealSheet
        count={copyMeal ? mealEntries(data, copyMeal).length : 0}
        fromMeal={copyMeal ?? "LUNCH"}
        kcal={data?.meals.find((entry) => entry.meal === copyMeal)?.kcal ?? 0}
        onClose={() => setCopyMeal(null)}
        onCopy={(toDay, toMeal) => void copyTo(toDay, toMeal)}
        title="Kopieren nach"
        visible={copyMeal !== null}
      />
    </>
  );
}
