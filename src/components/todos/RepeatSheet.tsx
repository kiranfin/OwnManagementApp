import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { RecurrenceType } from "../../types";
import { formatDayLabel, parseIsoDate } from "../../utils/todoDates";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { CalendarRange, X } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { RadioList } from "../ui/RadioList";
import { Stepper } from "../ui/Stepper";
import { Text } from "../ui/Text";
import { CalendarModal } from "./CalendarModal";
import {
  clampInterval,
  REPEAT_TYPE_OPTIONS,
  repeatLabel,
  repeatProblem,
  RepeatRule,
  toggleWeekday,
  WEEKDAY_SHORT,
  weekdayOfIsoDate,
  withRepeatType
} from "./recurrence";
import { todoSheetContent } from "./todoSheetLayout";

/** RadioList needs string values, "NONE" stands for "Nie". */
const NONE = "NONE";
type TypeValue = RecurrenceType | typeof NONE;
const typeOptions = REPEAT_TYPE_OPTIONS.map((option) => ({ label: option.label, value: (option.value ?? NONE) as TypeValue }));

type RepeatSheetProps = {
  onClose: () => void;
  onConfirm: (rule: RepeatRule) => void;
  /** Start day of the todo ("YYYY-MM-DD"), names the day of monthly and yearly rules and is the default weekday. */
  startDate: string;
  value: RepeatRule;
  visible: boolean;
};

/** Picks how a todo repeats: type, weekdays of a weekly rule, the interval of "Alle n Tage" and an optional end. */
export function RepeatSheet({ onClose, onConfirm, startDate, value, visible }: RepeatSheetProps) {
  const tokens = useTokens();
  const [rule, setRule] = useState(value);
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    if (visible) setRule(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start from the saved rule only when the sheet opens
  }, [visible]);

  const changeType = (type: TypeValue) => {
    const next = withRepeatType(rule, type === NONE ? null : type);
    const startWeekday = weekdayOfIsoDate(startDate);
    // A new weekly rule starts on the weekday of the todo, so it keeps its date.
    setRule(next.type === "WEEKLY" && !next.weekdays.length && startWeekday ? { ...next, weekdays: [startWeekday] } : next);
  };

  const problem = repeatProblem(rule, startDate);
  const until = rule.until ? parseIsoDate(rule.until) : null;

  return (
    <BottomSheet onClose={onClose} title="Wiederholen" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={todoSheetContent}>
        <RadioList onChange={changeType} options={typeOptions} value={rule.type ?? NONE} />

        {rule.type === "WEEKLY" ? (
          <View className="gap-2.5">
            <Text tone="soft" variant="labelS">
              An diesen Tagen
            </Text>
            <ChipRow>
              {WEEKDAY_SHORT.map((label, index) => (
                <Chip active={rule.weekdays.includes(index + 1)} key={label} label={label} onPress={() => setRule((current) => toggleWeekday(current, index + 1))} />
              ))}
            </ChipRow>
          </View>
        ) : null}

        {rule.type === "CUSTOM_INTERVAL" ? (
          <View className="gap-2.5">
            <Text tone="soft" variant="labelS">
              Abstand in Tagen
            </Text>
            <Stepper accessibilityLabel="Abstand in Tagen" live max={365} min={1} onChange={(interval) => setRule((current) => ({ ...current, interval: clampInterval(interval) }))} unit="Tage" value={rule.interval} />
          </View>
        ) : null}

        {rule.type ? (
          <ListGroup>
            <ListRow
              icon={CalendarRange}
              iconTone="accent"
              onPress={() => setCalendarOpen(true)}
              right={
                until ? (
                  <Pressable accessibilityLabel="Ende entfernen" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => setRule((current) => ({ ...current, until: "" }))}>
                    <X color={tokens.inkMuted} size={16} />
                  </Pressable>
                ) : null
              }
              title="Endet am"
              value={until ? formatDayLabel(until) : "Kein Ende"}
            />
          </ListGroup>
        ) : null}

        <View className="min-h-11 justify-center rounded-sm bg-surface-sunken px-3.5 py-2.5">
          <Text tone={problem ? "danger" : "soft"} variant="body">
            {problem ?? repeatLabel(rule, startDate)}
          </Text>
        </View>

        <Button block disabled={Boolean(problem)} onPress={() => onConfirm(rule)}>
          Übernehmen
        </Button>
      </BottomSheetScrollView>

      <CalendarModal onClose={() => setCalendarOpen(false)} onSelect={(until) => setRule((current) => ({ ...current, until }))} value={rule.until || startDate} visible={calendarOpen} />
    </BottomSheet>
  );
}
