import { View } from "react-native";
import { useTokens } from "../../../theme/useTokens";
import { Todo, UniCourse, UniEvent } from "../../../types";
import { formatClock, isSameDay } from "../../../utils/todoDates";
import { groupByDay } from "../../../utils/uni";
import { kindLabel, NO_COURSE_TILE } from "../../../utils/uniCourses";
import { deadlineDue } from "../../../utils/uniDeadlines";
import { eventTile, eventTimes } from "../../../utils/uniEvents";
import { Text } from "../../ui/Text";
import { useColorLook } from "../../ui/useColorLook";
import { dayHours, hourRange, placeDay } from "./timetable";

const HOUR_HEIGHT = 52;
/** Room above the first hour line, so its label is not cut off. */
const TOP = 12;
const COLUMNS = (days: number) => ({ display: "grid", gridTemplateColumns: `48px repeat(${days}, minmax(0, 1fr))` }) as const;

type DesktopTimetableProps = {
  courses: Map<string, UniCourse>;
  deadlines: Todo[];
  events: UniEvent[];
  now: Date;
  onOpenDeadline: (todo: Todo) => void;
  onPickCourse: (courseId: string) => void;
  pickedCourseId: string | null;
  weekStart: Date;
};

/** The week as a grid: submissions on top, the dates below them at their time. Saturday and Sunday only with entries. */
export function DesktopTimetable({ courses, deadlines, events, now, onOpenDeadline, onPickCourse, pickedCourseId, weekStart }: DesktopTimetableProps) {
  const tokens = useTokens();
  const look = useColorLook();
  const dueEntries = deadlines.map((todo) => ({ startAt: deadlineDue(todo) ?? "", todo }));
  const dueDays = groupByDay(dueEntries, weekStart);
  const days = groupByDay(events, weekStart)
    .map((day, index) => ({ ...day, due: dueDays[index].items }))
    .filter((day, index) => index < 5 || day.items.length || day.due.length);
  const { first, last } = hourRange(events);
  const hours = Array.from({ length: last - first }, (_, index) => first + index);
  const height = (last - first) * HOUR_HEIGHT + TOP;
  const top = (hour: number) => (hour - first) * HOUR_HEIGHT + TOP;
  const line = `1px solid ${tokens.line}`;
  const nowHour = now.getHours() + now.getMinutes() / 60;

  return (
    <View className="overflow-hidden rounded-md border border-line">
      <div style={{ ...COLUMNS(days.length), borderBottom: line }}>
        <span />
        {days.map((day) => (
          <div key={day.key} style={{ alignItems: "center", borderLeft: line, display: "flex", gap: 6, height: 44, justifyContent: "center" }}>
            <Text tone="muted" variant="labelS">
              {day.date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "")}
            </Text>
            <View className={`size-7 items-center justify-center rounded-full ${isSameDay(day.date, now) ? "bg-accent" : ""}`}>
              <Text tabular tone={isSameDay(day.date, now) ? "onAccent" : "ink"} variant="labelS">
                {day.date.getDate()}
              </Text>
            </View>
          </div>
        ))}
      </div>

      <div style={{ ...COLUMNS(days.length), borderBottom: line }}>
        <Text className="pr-2 pt-2 text-right" tone="muted" variant="caption">
          Fristen
        </Text>
        {days.map((day) => (
          <div key={day.key} style={{ borderLeft: line, display: "flex", flexDirection: "column", gap: 4, minHeight: 34, minWidth: 0, padding: 4 }}>
            {day.due.map(({ startAt, todo }) => {
              const course = (todo.uniCourseId && courses.get(todo.uniCourseId)) || NO_COURSE_TILE;
              const done = todo.status === "DONE";

              return (
                <button
                  aria-label={`${todo.title} bearbeiten`}
                  key={todo.id}
                  onClick={() => onOpenDeadline(todo)}
                  style={{ background: "transparent", border: `1px dashed ${done ? tokens.lineStrong : tokens.warningText}`, borderRadius: 6, cursor: "pointer", minWidth: 0, padding: "3px 7px", textAlign: "left" }}
                  title={`${course.abbreviation} ${todo.title}, ${formatClock(startAt)}`}
                  type="button"
                >
                  <Text className={done ? "line-through" : ""} numberOfLines={1} tone={done ? "muted" : "warning"} variant="caption">
                    {`${course.abbreviation} ${todo.title}, ${formatClock(startAt)}`}
                  </Text>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div style={{ ...COLUMNS(days.length), height, position: "relative" }}>
        <div style={{ position: "relative" }}>
          {hours.map((hour) => (
            <span key={hour} style={{ position: "absolute", right: 8, top: top(hour) - 8 }}>
              <Text tabular tone="muted" variant="caption">
                {String(hour).padStart(2, "0")}
              </Text>
            </span>
          ))}
        </div>
        {days.map((day) => {
          const today = isSameDay(day.date, now);

          return (
            <div key={day.key} style={{ borderLeft: line, position: "relative" }}>
              {today ? <View className="absolute inset-0 bg-accent-soft opacity-40" /> : null}
              {hours.map((hour) => (
                <span key={hour} style={{ background: tokens.line, height: 1, left: 0, opacity: 0.6, position: "absolute", right: 0, top: top(hour) }} />
              ))}
              {placeDay(day.items).map(({ entry, lane, lanes }) => {
                const tile = eventTile(entry);
                const { box, boxStyle, text, textStyle } = look(tile.color);
                const { from, to } = dayHours(entry);
                const times = eventTimes(entry);
                const picked = entry.courseId !== null && entry.courseId === pickedCourseId;
                const where = [`${times.from} bis ${times.to}`, entry.location].filter(Boolean).join(", ");

                return (
                  <button
                    aria-label={`${entry.title}, ${kindLabel(entry.kind)}, ${where}`}
                    aria-pressed={picked}
                    key={entry.id}
                    onClick={() => entry.courseId && onPickCourse(entry.courseId)}
                    style={{ background: "transparent", border: 0, cursor: entry.courseId ? "pointer" : "default", height: Math.max((to - from) * HOUR_HEIGHT - 2, 34), left: `calc(${(lane / lanes) * 100}% + 3px)`, padding: 0, position: "absolute", textAlign: "left", top: top(from), width: `calc(${100 / lanes}% - 6px)` }}
                    title={`${entry.title}, ${where}`}
                    type="button"
                  >
                    <View className={`h-full w-full overflow-hidden rounded-sm border-2 px-2 py-1 ${picked ? "border-accent" : "border-transparent"} ${box}`} style={boxStyle}>
                      <Text className={text} numberOfLines={1} style={textStyle} variant="labelS">
                        {tile.abbreviation === "?" ? entry.title : tile.abbreviation}
                      </Text>
                      <Text className={text} numberOfLines={1} style={textStyle} variant="caption">
                        {kindLabel(entry.kind)}
                      </Text>
                      <Text className={`mt-auto ${text}`} numberOfLines={1} style={textStyle} tabular variant="caption">
                        {[times.from, entry.location].filter(Boolean).join(", ")}
                      </Text>
                    </View>
                  </button>
                );
              })}
              {today && nowHour >= first && nowHour <= last ? <span style={{ background: tokens.danger, borderRadius: 2, height: 2, left: -3, position: "absolute", right: 0, top: top(nowHour) }} /> : null}
            </div>
          );
        })}
      </div>
    </View>
  );
}
