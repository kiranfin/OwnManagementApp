import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { CreateTodoInput } from "../../api/todos.api";
import { useTokens } from "../../theme/useTokens";
import { PriorityLane, Todo } from "../../types";
import { buildWeeks, CalendarMode, groupTodosByDay, pageAnchorIso, rangeTitle, shiftAnchor, startOfMonth, startOfWeek } from "../../utils/calendarGrid";
import { parseIsoDate, toIsoDate } from "../../utils/todoDates";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useCourseColors } from "../../hooks/useUni";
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
  const pager = useRef<SwipePagerHandle>(null);
  const popup = useTodoDayPopup(onOpen);
  const barsReady = useAfterTransition();
  const courseColors = useCourseColors();
  const detailWasOpen = useRef(false);
  const { returnToPopup } = popup;

  useEffect(() => {
    if (detailWasOpen.current && !detailOpen) returnToPopup();
    detailWasOpen.current = detailOpen;
  }, [detailOpen, returnToPopup]);
  // One object per calendar day: a new one on every render would draw all three pages again on each tap or swipe.
  const todayIso = toIsoDate(new Date());
  const today = useMemo(() => parseIsoDate(todayIso) ?? new Date(), [todayIso]);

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
  // Read through a ref, so the callback stays the same across swipes and the memoized pages are not drawn again.
  const view = useRef({ anchor, mode });
  view.current = { anchor, mode };
  const pickDay = useCallback(
    (day: Date) => {
      // The popup first, so its window is on its way while the grid marks the day.
      openDay(day);
      setSelected(day);
      // Tapping a grayed-out day of the neighbouring month jumps to that month.
      const current = view.current;
      if (current.mode === "month" && day.getMonth() !== current.anchor.getMonth()) setAnchor(startOfMonth(day));
    },
    [openDay]
  );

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

        <View className="flex-1">
          <SwipePager
            className="flex-1"
            fill
            onShift={move}
            ref={pager}
            renderPage={(offset) => (
              <TodoCalendarPage
                anchorIso={pageAnchorIso(mode, anchor, offset)}
                barsReady={offset === 0 || barsReady}
                byDay={byDay}
                courseColors={courseColors}
                mode={mode}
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
