import { useEffect, useState } from "react";
import { View } from "react-native";
import { Button } from "../ui/Button";
import { Stepper } from "../ui/Stepper";
import { Text } from "../ui/Text";

export type MacroPercents = { carbsPct: number; fatPct: number; proteinPct: number };

const STEP = 5;
const TOTAL = 100;
const LABELS = [
  { key: "proteinPct", label: "Eiweiß" },
  { key: "carbsPct", label: "Kohlenhydrate" },
  { key: "fatPct", label: "Fett" }
] as const;

type MacroSplitProps = { onSave: (value: MacroPercents) => void; saving: boolean; value: MacroPercents };

/** Share of protein, carbs and fat in percent. Only a split that adds up to 100 can be saved. */
export function MacroSplit({ onSave, saving, value }: MacroSplitProps) {
  const [draft, setDraft] = useState(value);
  const total = draft.proteinPct + draft.carbsPct + draft.fatPct;
  const changed = LABELS.some((entry) => draft[entry.key] !== value[entry.key]);

  useEffect(() => setDraft(value), [value]);

  return (
    <View className="gap-3">
      {LABELS.map((entry) => (
        <View className="flex-row items-center justify-between gap-3" key={entry.key}>
          <Text variant="body">{entry.label}</Text>
          <Stepper accessibilityLabel={`${entry.label} in Prozent`} max={TOTAL} onChange={(next) => setDraft((current) => ({ ...current, [entry.key]: next }))} step={STEP} unit="%" value={draft[entry.key]} />
        </View>
      ))}
      <Text tabular tone={total === TOTAL ? "muted" : "danger"} variant="bodyS">{total === TOTAL ? "Zusammen 100 %" : `Zusammen ${total} %, es müssen 100 % sein`}</Text>
      {changed ? <Button disabled={total !== TOTAL} loading={saving} onPress={() => onSave(draft)} size="sm" variant="secondary">Verteilung speichern</Button> : null}
    </View>
  );
}
