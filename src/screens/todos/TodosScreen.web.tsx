import { ScrollView, useWindowDimensions, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { CreateTodoSheet } from "../../components/todos/CreateTodoSheet";
import { DesktopTodoList } from "../../components/todos/desktop/DesktopTodoList";
import { DesktopWeekRow } from "../../components/todos/desktop/DesktopWeekRow";
import { OpenTodoMenu, useTodoMenu } from "../../components/todos/desktop/todoMenu";
import { TodoSidePanel } from "../../components/todos/desktop/TodoSidePanel";
import { TodosToolbar } from "../../components/todos/desktop/TodosToolbar";
import { useCalendarMonth } from "../../components/todos/desktop/useCalendarMonth";
import { TodoPanelState, useTodoPanel } from "../../components/todos/desktop/useTodoPanel";
import { detailFormToUpdate, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { TodoWeekdayLabels } from "../../components/todos/TodoWeekRow";
import { StateView } from "../../components/ui/StateView";
import { NARROW_WIDTH } from "../../desktop/shell.store";
import { useLinkAction } from "../../hooks/useLinkAction";
import { useCourseColors } from "../../hooks/useUni";
import { parseIsoDate, toIsoDate } from "../../utils/todoDates";
import { TodosRouteParams, TodosScreenState, useTodosScreen } from "./useTodosScreen";

type CalendarProps = {
  month: ReturnType<typeof useCalendarMonth>;
  onMenu: OpenTodoMenu;
  panel: TodoPanelState;
};

function MonthGrid({ month, onMenu, panel }: CalendarProps) {
  const courseColors = useCourseColors();
  const narrow = useWindowDimensions().width < NARROW_WIDTH;
  const today = new Date();
  const panelOpen = Boolean(panel.day || panel.todo);

  return (
    <View className="min-h-0 flex-1">
      <TodoWeekdayLabels />
      {month.weeks.map((week, index) => (
        <DesktopWeekRow
          byDay={month.byDay}
          courseColors={courseColors}
          isDimmed={(day) => day.getMonth() !== month.anchor.getMonth()}
          key={toIsoDate(week[0])}
          layout={month.layouts[index]}
          onMenu={onMenu}
          onOpen={panel.openTodo}
          onPickDay={(day) => {
            panel.openDay(day);
            // A grayed out day of the neighbouring month turns to that month.
            if (day.getMonth() !== month.anchor.getMonth()) month.show(day);
          }}
          selectedDay={panel.day}
          selectedId={panel.todo?.id ?? null}
          showTime={!narrow && !panelOpen}
          today={today}
          week={week}
        />
      ))}
    </View>
  );
}

/** Opens what Heute of the Windows app links to: a day or a todo, in the month it belongs to. */
function useCalendarLink(params: TodosRouteParams | undefined, screen: TodosScreenState, panel: TodoPanelState, show: (day: Date) => void) {
  // Waits for the todos, a link to one can only be followed once it is there.
  useLinkAction(!screen.todos.isLoading && (params?.day || params?.todoId) ? params : null, () => {
    screen.setView("calendar");
    const day = params?.day ? parseIsoDate(params.day) : null;
    if (day) {
      show(day);
      panel.openDay(day);
      return;
    }
    const todo = screen.all.find((entry) => entry.id === params?.todoId);
    if (!todo) return;
    if (todo.startAt) show(new Date(todo.startAt));
    panel.openTodo(todo);
  });
}

/** Todos in the Windows app: the month calendar or the list, with details and quick add in the side panel. */
export function TodosScreen({ route }: { route?: { params?: TodosRouteParams } }) {
  const screen = useTodosScreen(route?.params);
  const { actions, defaultLane, done, groups, query, selectedTodo, setSelectedId, setShowAdd, showAdd, showDone, todos, toggleDone, view, visible } = screen;
  const panel = useTodoPanel(screen);
  const month = useCalendarMonth(visible);
  const openMenu = useTodoMenu({ moveToTomorrow: actions.moveToTomorrow, remove: panel.remove, toggle: actions.toggle });
  useCalendarLink(route?.params, screen, panel, month.show);

  if (todos.isLoading) return <StateView title="Todos werden geladen" type="loading" />;
  if (todos.isError && !todos.data) return <StateView actionLabel="Erneut versuchen" message={todos.error.message} onAction={() => todos.refetch()} title="Todos konnten nicht geladen werden" type="error" />;

  const goToToday = () => {
    const today = new Date();
    month.show(today);
    panel.openDay(today);
  };

  return (
    <Screen columnWidth="100%" onRefresh={() => todos.refetch()} scroll={false}>
      <View className="min-h-0 flex-1 gap-3">
        <TodosToolbar month={{ move: month.move, title: month.title, today: goToToday }} screen={screen} />
        {view === "calendar" ? (
          <MonthGrid month={month} onMenu={openMenu} panel={panel} />
        ) : (
          <ScrollView className="min-h-0 flex-1">
            <DesktopTodoList
              done={done}
              groups={groups}
              onMenu={openMenu}
              onOpen={panel.openTodo}
              onToggle={actions.toggle}
              onToggleDone={toggleDone}
              searching={Boolean(query)}
              selectedId={panel.todo?.id ?? null}
              showDone={showDone}
            />
          </ScrollView>
        )}
      </View>

      <TodoSidePanel
        dayTodos={panel.day ? month.byDay.get(toIsoDate(panel.day)) ?? [] : []}
        defaultLane={defaultLane}
        onCreate={actions.create}
        onMenu={openMenu}
        onToggle={actions.toggle}
        panel={panel}
      />

      {showAdd ? <CreateTodoSheet defaultLane={defaultLane} onClose={() => setShowAdd(false)} onSubmit={(input) => actions.create(input, () => setShowAdd(false))} /> : null}

      {/* Device calendar entries and matches are read only and keep their own dialog. */}
      <TodoDetailSheet
        onClose={() => setSelectedId(null)}
        onDelete={panel.remove}
        onSave={(todo, form) => actions.update(todo, detailFormToUpdate(form))}
        onTakeOver={(todo) => actions.takeOver(todo, (created) => panel.openTodo(created))}
        onToggle={actions.toggle}
        takingOver={actions.takingOver}
        todo={selectedTodo?.source ? selectedTodo : null}
      />
    </Screen>
  );
}
