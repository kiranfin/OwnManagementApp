import { Pressable, StyleSheet, View } from "react-native";
import { ContextTarget } from "../../../desktop/ContextTarget";
import { useTokens } from "../../../theme/useTokens";
import { Todo, UniColor } from "../../../types";
import { WeekBar } from "../../../utils/calendarGrid";
import { formatClock, formatDayLabel, isSameDay, toIsoDate } from "../../../utils/todoDates";
import { isMultiDay } from "../../../utils/todoRange";
import { Repeat } from "../../ui/icons";
import { Text } from "../../ui/Text";
import { todoChipClasses, todoTextColor } from "../lanes";
import { isRepeating } from "../recurrence";
import { courseColorOf, useHexPaint } from "../TodoWeekRow";
import { OpenTodoMenu } from "./todoMenu";

const CELL_PADDING_TOP = 5;
const CELL_GAP = 3;
const BADGE_SIZE = 24;
const CHIP_HEIGHT = 22;
const BAR_RADIUS = 5;

type ChipProps = {
  courseColor?: UniColor;
  onMenu: OpenTodoMenu;
  onOpen: (todo: Todo) => void;
  selected: boolean;
  todo: Todo;
};

export type DesktopWeekRowProps = {
  byDay: Map<string, Todo[]>;
  courseColors?: ReadonlyMap<string, UniColor>;
  isDimmed: (day: Date) => boolean;
  /** Multi-day bars of this week, from `layoutWeekBars`. */
  layout: { bars: WeekBar[]; laneCount: number };
  onMenu: OpenTodoMenu;
  onOpen: (todo: Todo) => void;
  onPickDay: (day: Date) => void;
  /** Fixed height (the Heute card). Without it the row takes an equal share of its month. */
  rowHeight?: number;
  selectedDay: Date | null;
  selectedId: string | null;
  /** Start times at the end of the chips, for a window wide enough. */
  showTime?: boolean;
  today: Date;
  week: Date[];
};

/** A chip with its own click and right click, unlike the phone where the whole day is one button. */
function DesktopChip({ courseColor, onMenu, onOpen, selected, showTime, todo }: ChipProps & { showTime?: boolean }) {
  const tokens = useTokens();
  const classes = todoChipClasses(todo, courseColor);
  const paint = useHexPaint(classes.hex);
  const done = todo.status === "DONE";
  const textClass = `${classes.text} ${done ? "line-through" : ""}`;

  return (
    <ContextTarget onMenu={(x, y) => onMenu(todo, x, y)}>
      <Pressable
        accessibilityLabel={todo.title}
        accessibilityRole="button"
        className={`flex-row items-center gap-1 self-stretch rounded-[5px] border-l-2 px-1.5 ${classes.box} ${classes.edge} ${done ? "opacity-70" : ""} ${selected ? "outline outline-1 -outline-offset-1 outline-ink-soft" : ""}`}
        onPress={() => onOpen(todo)}
        style={[{ height: CHIP_HEIGHT }, paint?.box]}
      >
        {isRepeating(todo) ? <Repeat color={todoTextColor(todo, tokens)} size={12} /> : null}
        <Text className={`min-w-0 flex-1 ${textClass}`} numberOfLines={1} style={paint?.text} variant="caption">
          {todo.title}
        </Text>
        {showTime && todo.startAt && !todo.allDay ? (
          <Text className={`font-medium ${textClass}`} style={paint?.text} tabular variant="caption">
            {formatClock(todo.startAt)}
          </Text>
        ) : null}
      </Pressable>
    </ContextTarget>
  );
}

function DesktopBar({ bar, courseColor, onMenu, onOpen, selected, top }: Omit<ChipProps, "todo"> & { bar: WeekBar; top: number }) {
  const classes = todoChipClasses(bar.todo, courseColor);
  const paint = useHexPaint(classes.hex);
  const done = bar.todo.status === "DONE";

  return (
    <View
      pointerEvents="box-none"
      style={{
        height: CHIP_HEIGHT,
        left: `${(bar.startCol / 7) * 100}%`,
        paddingLeft: bar.contLeft ? 0 : 3,
        paddingRight: bar.contRight ? 0 : 3,
        position: "absolute",
        top,
        width: `${((bar.endCol - bar.startCol + 1) / 7) * 100}%`
      }}
    >
      <ContextTarget onMenu={(x, y) => onMenu(bar.todo, x, y)}>
        <Pressable
          accessibilityLabel={bar.todo.title}
          accessibilityRole="button"
          className={`flex-1 justify-center px-1.5 ${classes.box} ${classes.edge} ${done ? "opacity-70" : ""} ${selected ? "outline outline-1 -outline-offset-1 outline-ink-soft" : ""}`}
          onPress={() => onOpen(bar.todo)}
          style={[
            paint?.box,
            {
              borderBottomLeftRadius: bar.contLeft ? 0 : BAR_RADIUS,
              borderBottomRightRadius: bar.contRight ? 0 : BAR_RADIUS,
              borderLeftWidth: bar.contLeft ? 0 : 2,
              borderTopLeftRadius: bar.contLeft ? 0 : BAR_RADIUS,
              borderTopRightRadius: bar.contRight ? 0 : BAR_RADIUS
            }
          ]}
        >
          <Text className={`${classes.text} ${done ? "line-through" : ""}`} numberOfLines={1} style={paint?.text} variant="caption">
            {bar.todo.title}
          </Text>
        </Pressable>
      </ContextTarget>
    </View>
  );
}

/**
 * One week of the todo calendar in the Windows app. The day behind the entries opens the day, the entries open themselves.
 * Like on the phone every row has a fixed height and what does not fit is cut off, never "+n".
 */
export function DesktopWeekRow({ byDay, courseColors, isDimmed, layout, onMenu, onOpen, onPickDay, rowHeight, selectedDay, selectedId, showTime, today, week }: DesktopWeekRowProps) {
  const barTop = CELL_PADDING_TOP + BADGE_SIZE + CELL_GAP;
  const lanesHeight = layout.laneCount * (CHIP_HEIGHT + CELL_GAP);

  return (
    <View className={`flex-row overflow-hidden border-t border-line ${rowHeight === undefined ? "min-h-0 flex-1" : ""}`} style={rowHeight === undefined ? undefined : { height: rowHeight }}>
      {week.map((day, col) => {
        const dayTodos = byDay.get(toIsoDate(day)) ?? [];
        const isToday = isSameDay(day, today);
        const isSelected = selectedDay !== null && isSameDay(day, selectedDay);
        const dimmed = isDimmed(day);
        const weekendTone = col === 5 ? "text-saturday" : col === 6 ? "text-sunday" : "text-ink";

        return (
          <View className="min-w-0 flex-1 overflow-hidden" key={toIsoDate(day)}>
            <Pressable
              accessibilityLabel={`${formatDayLabel(day)}, ${dayTodos.length} Todos`}
              accessibilityRole="button"
              className={isSelected ? "bg-accent-soft" : ""}
              onPress={() => onPickDay(day)}
              style={StyleSheet.absoluteFill}
            />
            <View className={`px-[3px] ${dimmed ? "opacity-70" : ""}`} pointerEvents="box-none" style={{ gap: CELL_GAP, paddingTop: CELL_PADDING_TOP }}>
              <View className={`items-center justify-center self-center rounded-full px-1 ${isToday ? "bg-accent" : ""}`} pointerEvents="none" style={{ height: BADGE_SIZE, minWidth: BADGE_SIZE }}>
                <Text className={isToday ? "text-on-accent" : weekendTone} tabular variant="labelS">
                  {day.getDate()}
                </Text>
              </View>

              <View pointerEvents="box-none" style={{ gap: CELL_GAP, paddingTop: lanesHeight }}>
                {dayTodos
                  .filter((todo) => !isMultiDay(todo))
                  .map((todo) => (
                    <DesktopChip courseColor={courseColorOf(courseColors, todo)} key={todo.id} onMenu={onMenu} onOpen={onOpen} selected={todo.id === selectedId} showTime={showTime} todo={todo} />
                  ))}
              </View>
            </View>
          </View>
        );
      })}

      {layout.bars.map((bar) => (
        <DesktopBar
          bar={bar}
          courseColor={courseColorOf(courseColors, bar.todo)}
          key={bar.todo.id}
          onMenu={onMenu}
          onOpen={onOpen}
          selected={bar.todo.id === selectedId}
          top={barTop + bar.lane * (CHIP_HEIGHT + CELL_GAP)}
        />
      ))}
    </View>
  );
}
