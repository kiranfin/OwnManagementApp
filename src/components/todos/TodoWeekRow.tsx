import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { HexColor, Todo, UniColor } from "../../types";
import { WEEKDAY_LABELS, WeekBar } from "../../utils/calendarGrid";
import { formatDayLabel, isSameDay, toIsoDate } from "../../utils/todoDates";
import { isMultiDay } from "../../utils/todoRange";
import { Repeat } from "../ui/icons";
import { Text } from "../ui/Text";
import { todoChipClasses, todoTextColor } from "./lanes";
import { useThemeStore } from "../../store/theme.store";
import { userColorTones } from "../../theme/userColor";
import { isRepeating } from "./recurrence";

/** Chip sizes per grid density; the month grid has much shorter rows, so its chips are more compact. */
export const TODO_CHIP_SIZES = {
  compact: { font: 9, gap: 1, height: 14 },
  regular: { font: 10, gap: 2, height: 18 }
} as const;

type ChipSize = (typeof TODO_CHIP_SIZES)[keyof typeof TODO_CHIP_SIZES];

const CELL_PADDING_TOP = 4;
const CELL_GAP = 3;
const BADGE_SIZE = 22;
const BAR_RADIUS = 4;

type TodoWeekRowProps = {
  /** Course colors by course id, so an exam is drawn in the color of its course. */
  courseColors?: ReadonlyMap<string, UniColor>;
  /** Todos per local day ("YYYY-MM-DD"), from `groupTodosByDay`. */
  byDay: Map<string, Todo[]>;
  chip: ChipSize;
  /** Greys out a day, e.g. the neighbouring month or days that already passed. */
  isDimmed: (day: Date) => boolean;
  /** Multi-day bars of this week, from `layoutWeekBars`. */
  layout: { bars: WeekBar[]; laneCount: number };
  onPickDay: (day: Date) => void;
  /** Fixed height (the Heute card). Without it the row takes an equal share of its page, so the grid needs no measuring first. */
  rowHeight?: number;
  selectedDay: Date | null;
  today: Date;
  week: Date[];
};

/**
 * One week of the todo calendar (variant A): seven day cells with fixed height, single-day chips under the
 * day number and multi-day todos as bars across the cells. Entries that do not fit are cut off, never "+n".
 */
export function TodoWeekRow({ byDay, chip, courseColors, isDimmed, layout, onPickDay, rowHeight, selectedDay, today, week }: TodoWeekRowProps) {
  const barTop = CELL_PADDING_TOP + BADGE_SIZE + CELL_GAP;

  return (
    <View className={`flex-row overflow-hidden border-t border-line ${rowHeight === undefined ? "flex-1" : ""}`} style={rowHeight === undefined ? undefined : { height: rowHeight }}>
      {week.map((day, col) => {
        const dayTodos = byDay.get(toIsoDate(day)) ?? [];
        const singles = dayTodos.filter((todo) => !isMultiDay(todo));
        const isToday = isSameDay(day, today);
        const isSelected = selectedDay !== null && isSameDay(day, selectedDay);
        const dimmed = isDimmed(day);
        const weekendTone = col === 5 ? "text-saturday" : col === 6 ? "text-sunday" : "";

        return (
          <Pressable
            accessibilityLabel={`${formatDayLabel(day)}, ${dayTodos.length} Todos`}
            accessibilityRole="button"
            className={`flex-1 items-center overflow-hidden px-0.5 active:bg-accent-soft ${isSelected ? "bg-accent-soft" : ""} ${dimmed ? "opacity-45" : ""}`}
            key={toIsoDate(day)}
            onPress={() => onPickDay(day)}
            style={{ gap: CELL_GAP, paddingTop: CELL_PADDING_TOP }}
          >
            <View className={`items-center justify-center rounded-full px-1 ${isToday ? "bg-accent" : ""}`} style={{ height: BADGE_SIZE, minWidth: BADGE_SIZE }}>
              <Text className={isToday ? "text-on-accent" : weekendTone || (dimmed ? "text-ink-muted" : "text-ink")} tabular variant="labelS">
                {day.getDate()}
              </Text>
            </View>

            <View className="self-stretch" style={{ gap: chip.gap, paddingTop: layout.laneCount * (chip.height + chip.gap) }}>
              {singles.map((todo) => (
                <TodoChip chip={chip} courseColor={courseColorOf(courseColors, todo)} key={todo.id} todo={todo} />
              ))}
            </View>
          </Pressable>
        );
      })}

      {layout.bars.map((bar) => (
        <TodoBar bar={bar} chip={chip} courseColor={courseColorOf(courseColors, bar.todo)} key={bar.todo.id} top={barTop + bar.lane * (chip.height + chip.gap)} />
      ))}
    </View>
  );
}

/** "Mo" to "So" above the week rows, Saturday and Sunday in their calendar colors. */
export function TodoWeekdayLabels() {
  return (
    <View className="flex-row pb-1.5">
      {WEEKDAY_LABELS.map((label, index) => (
        <Text className={`flex-1 text-center ${index === 5 ? "text-saturday" : index === 6 ? "text-sunday" : ""}`} key={label} tone="muted" variant="caption">
          {label}
        </Text>
      ))}
    </View>
  );
}

/** The color of the course an exam belongs to, if it is known. */
export const courseColorOf = (colors: ReadonlyMap<string, UniColor> | undefined, todo: Todo) => (todo.uniCourseId ? colors?.get(todo.uniCourseId) : undefined);

/** Box, edge and text styles of a chip in a picked color, nothing for the class based ones. */
export function useHexPaint(hex: HexColor | undefined) {
  const mode = useThemeStore((state) => state.mode);
  if (!hex) return undefined;
  const tones = userColorTones(hex, mode);
  return { box: { backgroundColor: tones.soft, borderColor: tones.ink }, text: { color: tones.text } };
}

/** A repeating todo starts its chip with a small repeat icon in the text color. Only the open occurrence exists. */
function TodoChip({ chip, courseColor, todo }: { chip: ChipSize; courseColor?: UniColor; todo: Todo }) {
  const tokens = useTokens();
  const classes = todoChipClasses(todo, courseColor);
  const paint = useHexPaint(classes.hex);
  const done = todo.status === "DONE";

  return (
    <View className={`flex-row items-center gap-px self-stretch rounded-[4px] border-l-2 px-[3px] ${classes.box} ${classes.edge} ${done ? "opacity-45" : ""}`} style={[{ height: chip.height }, paint?.box]}>
      {isRepeating(todo) ? <Repeat color={todoTextColor(todo, tokens)} size={chip.font} /> : null}
      <Text className={`min-w-0 flex-1 ${classes.text} ${done ? "line-through" : ""}`} ellipsizeMode="tail" numberOfLines={1} style={[{ fontSize: chip.font, lineHeight: chip.height - 2 }, paint?.text]} variant="caption">
        {todo.title}
      </Text>
    </View>
  );
}

function TodoBar({ bar, chip, courseColor, top }: { bar: WeekBar; chip: ChipSize; courseColor?: UniColor; top: number }) {
  const classes = todoChipClasses(bar.todo, courseColor);
  const paint = useHexPaint(classes.hex);
  const done = bar.todo.status === "DONE";

  return (
    <View
      pointerEvents="none"
      style={{
        height: chip.height,
        left: `${(bar.startCol / 7) * 100}%`,
        paddingLeft: bar.contLeft ? 0 : 2,
        paddingRight: bar.contRight ? 0 : 2,
        position: "absolute",
        top,
        width: `${((bar.endCol - bar.startCol + 1) / 7) * 100}%`
      }}
    >
      <View
        className={`flex-1 justify-center px-1 ${classes.box} ${classes.edge} ${done ? "opacity-45" : ""}`}
        style={[paint?.box, {
          borderBottomLeftRadius: bar.contLeft ? 0 : BAR_RADIUS,
          borderBottomRightRadius: bar.contRight ? 0 : BAR_RADIUS,
          borderLeftWidth: bar.contLeft ? 0 : 2,
          borderTopLeftRadius: bar.contLeft ? 0 : BAR_RADIUS,
          borderTopRightRadius: bar.contRight ? 0 : BAR_RADIUS
        }]}
      >
        <Text className={`${classes.text} ${done ? "line-through" : ""}`} ellipsizeMode="tail" numberOfLines={1} style={[{ fontSize: chip.font, lineHeight: chip.height - 2 }, paint?.text]} variant="caption">
          {bar.todo.title}
        </Text>
      </View>
    </View>
  );
}
