import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { DiaryEntry, Meal } from "../../types";
import { amountLabel, formatKcal, MEAL_META } from "../../utils/nutrition";
import { Copy, MoreHorizontal, Plus } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

type MealSectionProps = {
  entries: DiaryEntry[];
  kcal: number;
  meal: Meal;
  onAdd: () => void;
  onCopyFromYesterday: () => void;
  onMenu: () => void;
  onOpenEntry: (entry: DiaryEntry) => void;
};

function EntryRow({ entry, onPress }: { entry: DiaryEntry; onPress: () => void }) {
  return (
    <Pressable accessibilityHint="Öffnet den Eintrag" accessibilityRole="button" className="min-h-14 flex-row items-center gap-3 border-t border-line py-2 pl-[60px] pr-3.5 active:opacity-70" onPress={onPress}>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="body">
          {entry.name}
        </Text>
        <View className="flex-row items-center gap-1.5">
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {amountLabel(entry)}
          </Text>
          {entry.source === "CANTEEN" ? <Tag label="Kantine" tone="amber" /> : null}
        </View>
      </View>
      <Text tabular tone="soft" variant="bodyS">
        {formatKcal(entry.kcal)}
      </Text>
    </Pressable>
  );
}

/** One meal of the diary: header with tile, kcal and menu, its entries and the "Eintragen" row. Board "Tagebuch". */
export function MealSection({ entries, kcal, meal, onAdd, onCopyFromYesterday, onMenu, onOpenEntry }: MealSectionProps) {
  const tokens = useTokens();
  const meta = MEAL_META[meal];
  const empty = entries.length === 0;

  return (
    <View accessibilityLabel={meta.label} className="overflow-hidden rounded-md border border-line bg-surface">
      <View className="min-h-14 flex-row items-center gap-3 py-2 pl-3 pr-3.5">
        <IconTile icon={meta.icon} size={36} tone={meta.tone} />
        <View className="min-w-0 flex-1">
          <Text variant="h6">{meta.label}</Text>
          {empty ? (
            <Text tone="muted" variant="bodyS">
              Noch nichts eingetragen
            </Text>
          ) : null}
        </View>
        {empty ? null : (
          <Text tabular variant="labelS">{`${formatKcal(kcal)} kcal`}</Text>
        )}
        <Pressable accessibilityLabel={`Mehr zu ${meta.label}`} accessibilityRole="button" className="-mr-2 size-11 items-center justify-center" onPress={onMenu}>
          <MoreHorizontal color={tokens.inkMuted} size={20} />
        </Pressable>
      </View>

      {entries.map((entry) => (
        <EntryRow entry={entry} key={entry.id} onPress={() => onOpenEntry(entry)} />
      ))}

      {empty ? (
        <View className="flex-row gap-2 pb-3 pl-[60px] pr-3 pt-1">
          <Pressable accessibilityRole="button" className="h-9 flex-row items-center gap-1.5 rounded-full bg-accent-soft px-3 active:opacity-70" hitSlop={4} onPress={onAdd}>
            <Plus color={tokens.accentText} size={16} />
            <Text tone="accent" variant="labelS">
              Eintragen
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" className="h-9 flex-row items-center gap-1.5 rounded-full border border-line px-3 active:opacity-70" hitSlop={4} onPress={onCopyFromYesterday}>
            <Copy color={tokens.inkSoft} size={16} />
            <Text tone="soft" variant="labelS">
              Von gestern
            </Text>
          </Pressable>
        </View>
      ) : (
        <Pressable accessibilityRole="button" className="min-h-12 flex-row items-center gap-2 border-t border-line pl-[60px] active:opacity-70" onPress={onAdd}>
          <Plus color={tokens.accentText} size={18} />
          <Text tone="accent" variant="labelS">
            Eintragen
          </Text>
        </Pressable>
      )}
    </View>
  );
}
