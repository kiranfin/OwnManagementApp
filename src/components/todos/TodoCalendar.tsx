import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LayoutChangeEvent, Pressable, View } from "react-native";
import { CreateTodoInput } from "../../api/todos.api";
import { useTokens } from "../../theme/useTokens";
import { PriorityLane, Todo } from "../../types";
import { buildWeeks, CalendarMode, groupTodosByDay, rangeTitle, shiftAnchor, startOfMonth, startOfWeek } from "../../utils/calendarGrid";
import { toIsoDate } from "../../utils/todoDates";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useTodoDayPopup } from "../../hooks/useTodoDayPopup";
import { Button } from "../ui/Button";
import { CalendarDays, ChevronLeft, ChevronRight } from "../ui/icons";
import { Segmented } from "../ui/Segmented";
import { SwipePager, SwipePagerHandle } from "../ui/SwipePager";
import { Text } from "../ui/Text";
import { TodoDayModal } from "./TodoDayModal";
import { TodoCalendarPage } from "./TodoCalendarPage";
import { TodoWeekdayLabels } from "./TodoWeekRow";

type TodoCalendarProps = {
  /** True while a todo sheet is open. When it closes, the day popup it was opened from comes back. */
  detailOpen: boolean;
  /** Lane for todos added from the day popup. */
  defaultLane: PriorityLane;
  onCreate: (input: CreateTodoInput, onCreated: () => void) => void;
  onDelete: (todo: Todo) => void;
  onMoveToTomorrow: (todo: Todo) => void;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  /** Already filtered by lane / search. Todos without a start date are not shown. */
  todos: Todo[];
};

const MODES: { label: string; value: CalendarMode }[] = [
  { label: "2 Wochen", value: "twoWeeks" },
  { label: "Monat", value: "month" }
];

/**
 * Todo calendar, variant A: the grid fills the available height, every week row has the same fixed
 * height and entries that do not fit are cut off (no "+n"). Tapping a day opens the day popup. Swiping the grid
 * changes the month (or the two weeks), the arrows do the same with a slide.
 */
export function TodoCalendar({ defaultLane, detailOpen, onCreate, onDelete, onMoveToTomorrow, onOpen, onToggle, todos }: TodoCalendarProps) {
  const tokens = useTokens();
  const [mode, setMode] = useState<CalendarMode>("month");
  const [anchor, setAnchor] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => new Date());
  const [gridHeight, setGridHeight] = useState(0);
  const pager = useRef<SwipePagerHandle>(null);
  const popup = useTodoDayPopup(onOpen);
  const barsReady = useAfterTransition();
  const detailWasOpen = useRef(false);
  const { returnToPopup } = popup;

  useEffect(() => {
    if (detailWasOpen.current && !detailOpen) returnToPopup();
    detailWasOpen.current = detailOpen;
  }, [detailOpen, returnToPopup]);
  // A new date object per navigation is enough: the day only changes while the app is closed or the user moves on.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const today = useMemo(() => new Date(), [anchor, mode, selected]);

  const weeks = useMemo(() => buildWeeks(mode, anchor), [anchor, mode]);
  const byDay = useMemo(() => groupTodosByDay(todos), [todos]);

  const switchMode = (next: CalendarMode) => {
    if (next === mode) return;
    setMode(next);
    setAnchor(next === "month" ? startOfMonth(selected) : startOfWeek(selected));
  };

  const goToToday = () => {
    const now = new Date();
    setSelected(now);
    setAnchor(mode === "month" ? startOfMonth(now) : startOfWeek(now));
  };

  const move = useCallback((direction: -1 | 1) => setAnchor((current) => shiftAnchor(mode, current, direction)), [mode]);

  const { openDay } = popup;
  const pickDay = useCallback(
    (day: Date) => {
      setSelected(day);
      // Tapping a grayed-out day of the neighbouring month jumps to that month.
      if (mode === "month" && day.getMonth() !== anchor.getMonth()) setAnchor(startOfMonth(day));
      openDay(day);
    },
    [anchor, mode, openDay]
  );

  const onGridLayout = (event: LayoutChangeEvent) => setGridHeight(event.nativeEvent.layout.height);

  return (
    <View className="flex-1">
      <View className="flex-1 overflow-hidden rounded-md border border-line bg-surface">
        <View className="flex-row items-center justify-between gap-3 px-3 pt-3">
          <View className="w-56">
            <Segmented onChange={switchMode} options={MODES} value={mode} />
          </View>
          <Button icon={CalendarDays} onPress={goToToday} size="sm" variant="secondary">
            Heute
          </Button>
        </View>

        <View className="flex-row items-center justify-between px-2 py-0.5">
          <Pressable accessibilityLabel="Zurück" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => pager.current?.go(-1)}>
            <ChevronLeft color={tokens.inkMuted} size={20} />
          </Pressable>
          <Text variant="h5">{rangeTitle(mode, weeks, anchor)}</Text>
          <Pressable accessibilityLabel="Weiter" accessibilityRole="button" className="size-11 items-center justify-center" hitSlop={4} onPress={() => pager.current?.go(1)}>
            <ChevronRight color={tokens.inkMuted} size={20} />
          </Pressable>
        </View>

        <TodoWeekdayLabels />

        <View className="flex-1" onLayout={onGridLayout}>
          <SwipePager
            className="flex-1"
            onShift={move}
            pageKey={`${mode}:${toIsoDate(anchor)}`}
            ref={pager}
            renderPage={(offset) => (
              <TodoCalendarPage
                anchor={anchor}
                barsReady={offset === 0 || barsReady}
                byDay={byDay}
                gridHeight={gridHeight}
                mode={mode}
                offset={offset}
                onPickDay={pickDay}
                selectedDay={offset === 0 ? popup.selectedDay : null}
                today={today}
                todos={todos}
              />
            )}
          />
        </View>
      </View>

      <TodoDayModal
        day={popup.day}
        defaultLane={defaultLane}
        onClose={popup.close}
        onCreate={onCreate}
        onDelete={onDelete}
        onDismiss={popup.flushPendingOpen}
        onMoveToTomorrow={onMoveToTomorrow}
        onOpen={popup.openTodo}
        onToggle={onToggle}
        todos={popup.day ? byDay.get(toIsoDate(popup.day)) ?? [] : []}
        visible={popup.open}
      />
    </View>
  );
}
