import { CLICK_ACTIONS } from "./clickActions";
import { fitRows, widgetSize } from "./layout";
import { appLink } from "./links";
import { calendarCounts, calendarWeeks, monthName, nextTodo, nextTodoLine, overdueLabel, todayCounts, todayTodos, weeksThatFit } from "./models/todos";
import { Column, Divider, Gap, Grow, Row, RoundButton } from "./parts/blocks";
import { RoundCheck } from "./parts/checks";
import { Label } from "./parts/Label";
import { TodoWeeks } from "./parts/TodoWeeks";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { loadSource, readCalendarMatches, readSource, todosSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";
import { Todo } from "../types";
import { isOverdue } from "../utils/todoRange";
import { formatClock } from "../utils/todoDates";

/** `todos` also holds the calendar matches: only the calendar sizes show them, the others skip entries with a source. */
type TodosData = { offline: boolean; todos: Todo[]; updatedAt: number | null };

const LINK = "todos";
const CREATE_LINK = "todos?create=1";

function CreateButton({ colors }: { colors: WidgetColors }) {
  return <RoundButton background={colors.accSoft} color={colors.accT} icon="plus" label="Todo anlegen" uri={appLink(CREATE_LINK)} />;
}

function Heading({ colors, data, now, title }: { colors: WidgetColors; data: TodosData; now: Date; title: string }) {
  const counts = calendarCounts(data.todos, now);
  const line = counts.overdue ? `${counts.open} offen, ${counts.overdue} drüber` : `${counts.open} offen`;
  return (
    <Row style={{ height: 44, paddingLeft: 6 }}>
      <Grow>
        <Label color={colors.ink} lineHeight={22} size={18} text={title} weight={600} />
        {data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : <Label color={colors.muted} lineHeight={16} size={12} text={line} />}
      </Grow>
      <CreateButton colors={colors} />
    </Row>
  );
}

/** Padding, heading, gap and weekday labels above the weeks, and the 4dp gap above each week. */
const CALENDAR_CHROME = 24 + 44 + 4 + 16;
const WEEK_GAP = 4;

/** Three rows and more: the month calendar with 2, 3 or 4 weeks, as many as fit readably. */
function Weeks({ colors, data, height, now }: { colors: WidgetColors; data: TodosData; height: number; now: Date }) {
  const available = height - CALENDAR_CHROME;
  const count = weeksThatFit(available);
  const rowHeight = Math.floor(available / count) - WEEK_GAP;
  const weeks = calendarWeeks(data.todos, count, rowHeight, now);
  return (
    <WidgetShell background={colors.surface} label="Todos" link={LINK} padding={12}>
      <Heading colors={colors} data={data} now={now} title={monthName(now).replace(/^./, (letter) => letter.toUpperCase())} />
      <Gap height={4} />
      <TodoWeeks colors={colors} rowHeight={rowHeight} weeks={weeks} />
    </WidgetShell>
  );
}

function ThisWeek({ colors, data, height, now }: { colors: WidgetColors; data: TodosData; height: number; now: Date }) {
  const rowHeight = height - 24 - 24 - 16 - 8;
  const counts = calendarCounts(data.todos, now);
  return (
    <WidgetShell background={colors.surface} label="Todos" link={LINK} padding={12}>
      <Row style={{ height: 24, paddingHorizontal: 6 }}>
        <Grow>
          <Label color={colors.ink} lineHeight={20} size={15} text="Diese Woche" weight={600} />
        </Grow>
        {data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : <Label color={colors.muted} lineHeight={16} size={12} text={`${counts.open} offen`} />}
      </Row>
      <Gap height={4} />
      <TodoWeeks colors={colors} rowHeight={rowHeight} weeks={calendarWeeks(data.todos, 1, rowHeight, now)} />
    </WidgetShell>
  );
}

function NextBar({ colors, data, now }: { colors: WidgetColors; data: TodosData; now: Date }) {
  const next = nextTodo(data.todos, now);
  const others = Math.max(0, todayTodos(data.todos, now).filter((todo) => !isOverdue(todo, now)).length - 1);
  return (
    <WidgetShell background={colors.surface} label="Todos" link={LINK} paddingLeft={18} paddingRight={12} style={{ justifyContent: "center" }}>
      <Row>
        {next ? <RoundCheck action={CLICK_ACTIONS.tickTodo} actionData={{ id: next.id }} borderColor={colors.strong} height={44} label={`${next.title} abhaken`} /> : null}
        <Grow>
          <Label color={colors.ink} lineHeight={22} size={16} text={next ? next.title : "Heute ist nichts offen"} weight={600} />
          <Label color={colors.muted} lineHeight={18} size={13} text={next ? nextTodoLine(next, others) : "Neues Todo mit Plus"} />
        </Grow>
        <CreateButton colors={colors} />
      </Row>
    </WidgetShell>
  );
}

function NextSmall({ colors, data, now }: { colors: WidgetColors; data: TodosData; now: Date }) {
  const next = nextTodo(data.todos, now);
  const time = next?.startAt && !next.allDay ? formatClock(next.startAt) : "Heute";
  return (
    <WidgetShell background={colors.surface} label="Todos" link={LINK} paddingHorizontal={16} paddingVertical={12} style={{ justifyContent: "center" }}>
      <Label color={colors.accT} lineHeight={16} size={12} text="Als Nächstes" weight={600} />
      <Label color={colors.ink} lineHeight={22} size={16} text={next ? next.title : "Nichts offen"} weight={600} />
      {next ? <Label color={colors.muted} lineHeight={18} size={13} text={time} /> : null}
    </WidgetShell>
  );
}

const SQUARE_ROW = 36;
const SQUARE_GAP = 6;

function TodayList({ colors, data, height, now }: { colors: WidgetColors; data: TodosData; height: number; now: Date }) {
  const counts = todayCounts(data.todos, now);
  const count = fitRows(height - 28 - 22 - SQUARE_GAP, SQUARE_ROW + SQUARE_GAP);
  const rows = todayTodos(data.todos, now).slice(0, count);
  return (
    <WidgetShell background={colors.surface} label="Todos" link={LINK} padding={14}>
      <Row style={{ height: 22 }}>
        <Grow>
          <Label color={colors.ink} lineHeight={20} size={15} text="Heute" weight={600} />
        </Grow>
        {counts.overdue ? <Label color={colors.bad} lineHeight={16} size={12} text={`${counts.overdue} drüber`} weight={600} /> : null}
      </Row>
      <Gap height={SQUARE_GAP} />
      {rows.map((todo, index) => (
        <Column key={todo.id} style={{ width: "match_parent" }}>
          <Row style={{ height: SQUARE_ROW - 1 }}>
            <RoundCheck action={CLICK_ACTIONS.tickTodo} actionData={{ id: todo.id }} borderColor={isOverdue(todo, now) ? colors.bad : colors.strong} height={SQUARE_ROW - 1} label={`${todo.title} abhaken`} />
            <Grow>
              <Label color={colors.ink} lineHeight={18} size={14} text={isOverdue(todo, now) ? `${todo.title}, ${overdueLabel(todo, now)}` : todo.title} weight={500} />
            </Grow>
          </Row>
          {index === rows.length - 1 ? null : <Divider color={colors.line} />}
        </Column>
      ))}
      {rows.length === 0 ? <Label color={colors.muted} lineHeight={18} size={13} text="Heute ist nichts offen" /> : null}
    </WidgetShell>
  );
}

/** The Todos widget: calendar of 2 to 4 weeks, this week, the next todo, today's list. */
export const TodosWidget = defineWidget<TodosData>({
  fetch: async ({ now, session }) => {
    const result = await loadSource(todosSource(session.userId));
    const matches = await readCalendarMatches(now);
    return { offline: result.offline, todos: [...(result.data ?? []), ...matches], updatedAt: result.updatedAt };
  },
  link: LINK,
  queryRoots: ["todos", "tischtennis"],
  read: async ({ now, session }) => {
    const result = readSource(todosSource(session.userId));
    if (!result.data) return null;
    return { offline: false, todos: [...result.data, ...(await readCalendarMatches(now))], updatedAt: result.updatedAt };
  },
  title: "Todos",
  view: (data, { colors, now }, { height, width }) => {
    const size = widgetSize(width, height);
    if (size === "4x4") return <Weeks colors={colors} data={data} height={height} now={now} />;
    if (size === "4x2") return <ThisWeek colors={colors} data={data} height={height} now={now} />;
    if (size === "4x1") return <NextBar colors={colors} data={data} now={now} />;
    if (size === "2x2") return <TodayList colors={colors} data={data} height={height} now={now} />;
    return <NextSmall colors={colors} data={data} now={now} />;
  }
});
