import { Fragment } from "react";
import { Screen } from "../../components/layout/Screen";
import { TodayReorderList } from "../../components/today/TodayReorderList";
import { TodayWidgetGrid } from "../../components/today/TodayWidget";
import { TodayTodoCalendarCard } from "../../components/todos/TodayTodoCalendarCard";
import { detailFormToUpdate, TodoDetailSheet } from "../../components/todos/TodoDetailSheet";
import { DayHeader } from "../../components/ui/DayHeader";
import { IconButton } from "../../components/ui/IconButton";
import { ArrowUpDown, Check } from "../../components/ui/icons";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { homeWidgets, TodayHouseholdSheet, todayLoadState, TodayTravelRow, TodayWeather } from "./todayParts";
import { TodayNavigation, useTodayScreen } from "./useTodayScreen";

/**
 * Heute: the date, weather, Bus und Bahn next to a birthday (full width when nobody has one), the todo calendar
 * for two weeks and colored widgets below it, which can be reordered.
 */
export function TodayScreen({ navigation }: { navigation: TodayNavigation }) {
  const today = useTodayScreen(navigation);
  const { editing, todoActions, todoList } = today;
  const widgets = homeWidgets({ navigation, today });
  const openTodo = (id: string) => today.setSelectedTodoId(id);

  const loadState = todayLoadState(today);
  if (loadState) return loadState;

  return (
    <Screen onRefresh={today.refresh}>
      <DayHeader
        action={<IconButton accessibilityLabel={editing ? "Anordnen beenden" : "Widgets anordnen"} active={editing} icon={editing ? Check : ArrowUpDown} onPress={today.toggleEditing} />}
        date={new Date()}
      />
      <StaleNotice query={today.staleQueries} />

      {editing ? (
        <TodayReorderList onMove={today.moveWidget} onReset={today.resetWidgets} order={today.order} />
      ) : (
        <>
          <TodayWeather navigation={navigation} />
          <TodayTravelRow navigation={navigation} today={today} />
          <TodayTodoCalendarCard
            onCreate={todoActions.create}
            onDelete={(todo) => todoActions.removeTodo(todo)}
            onMoveToTomorrow={todoActions.moveToTomorrow}
            onOpen={(todo) => openTodo(todo.id)}
            onShowAll={() => navigation.navigate("TodosList")}
            onToggle={todoActions.toggle}
            todos={todoList}
          />
          <TodayWidgetGrid>
            {today.shownWidgets.map((id) => (
              <Fragment key={id}>{widgets[id]()}</Fragment>
            ))}
          </TodayWidgetGrid>
        </>
      )}

      <TodoDetailSheet
        onClose={() => today.setSelectedTodoId(null)}
        onDelete={(todo) => todoActions.removeTodo(todo, () => today.setSelectedTodoId(null))}
        onSave={(todo, form) => todoActions.update(todo, detailFormToUpdate(form))}
        onTakeOver={(todo) => todoActions.takeOver(todo, (created) => openTodo(created.id))}
        onToggle={todoActions.toggle}
        takingOver={todoActions.takingOver}
        todo={today.selectedTodo}
      />

      <TodayHouseholdSheet navigation={navigation} today={today} />
    </Screen>
  );
}
