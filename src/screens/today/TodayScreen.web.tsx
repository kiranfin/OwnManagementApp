import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { TodayCell, TodayColumns } from "../../components/today/desktop/TodayColumns";
import { WIDGET_PLACEMENT } from "../../components/today/desktop/widgetPlacement";
import { TodayReorderList } from "../../components/today/TodayReorderList";
import { DesktopTodoCard } from "../../components/todos/desktop/DesktopTodoCard";
import { Button } from "../../components/ui/Button";
import { DayHeader } from "../../components/ui/DayHeader";
import { IconButton } from "../../components/ui/IconButton";
import { ArrowUpDown, Check, Plus } from "../../components/ui/icons";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { toIsoDate } from "../../utils/todoDates";
import { homeWidgets, TodayBirthday, TodayHouseholdSheet, todayLoadState, TodayTransit, TodayWeather } from "./todayParts";
import { TodayNavigation, TodayScreenState, useTodayScreen } from "./useTodayScreen";

const PAGE_WIDTH = 1240;
const REORDER_WIDTH = 720;
/** Weather, travel and the calendar come before the widgets, also in one column. */
const FIRST = { birthday: -2, calendar: -1, transit: -3, weather: -4 };

function HeaderActions({ navigation, today }: { navigation: TodayNavigation; today: TodayScreenState }) {
  const { editing } = today;

  return (
    <View className="flex-row items-center gap-2">
      <IconButton accessibilityLabel={editing ? "Anordnen beenden" : "Widgets anordnen"} active={editing} icon={editing ? Check : ArrowUpDown} onPress={today.toggleEditing} />
      <Button icon={Plus} onPress={() => navigation.navigate("TodosList", { create: true })} size="sm">
        Neu
      </Button>
    </View>
  );
}

function HomeColumns({ navigation, today }: { navigation: TodayNavigation; today: TodayScreenState }) {
  const { todoActions, todoList } = today;
  const widgets = homeWidgets({ navigation, today });
  const column = (name: "main" | "side") =>
    today.shownWidgets.map((id, index) =>
      WIDGET_PLACEMENT[id].column === name ? (
        <TodayCell key={id} order={index} size={WIDGET_PLACEMENT[id].size}>
          {widgets[id]()}
        </TodayCell>
      ) : null
    );

  return (
    <TodayColumns
      main={
        <>
          <TodayCell order={FIRST.calendar}>
            <DesktopTodoCard
              actions={{ moveToTomorrow: todoActions.moveToTomorrow, remove: (todo) => todoActions.removeTodo(todo), toggle: todoActions.toggle }}
              onOpen={(todo) => navigation.navigate("TodosList", { todoId: todo.id })}
              onPickDay={(day) => navigation.navigate("TodosList", { day: toIsoDate(day) })}
              onShowAll={() => navigation.navigate("TodosList")}
              todos={todoList}
            />
          </TodayCell>
          {column("main")}
        </>
      }
      side={
        <>
          <TodayCell order={FIRST.weather}>
            <TodayWeather navigation={navigation} />
          </TodayCell>
          <TodayCell order={FIRST.transit}>
            <TodayTransit navigation={navigation} today={today} wide={false} />
          </TodayCell>
          <TodayCell order={FIRST.birthday}>
            <TodayBirthday navigation={navigation} today={today} />
          </TodayCell>
          {column("side")}
        </>
      }
    />
  );
}

/**
 * Heute in the Windows app: the todo calendar and the wide widgets on the left, weather, Bus und Bahn and the small ones on
 * the right, one column when the window is narrow. Todos open on the Todos page, which has the side panel.
 */
export function TodayScreen({ navigation }: { navigation: TodayNavigation }) {
  const today = useTodayScreen(navigation);

  const loadState = todayLoadState(today);
  if (loadState) return loadState;

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={today.refresh}>
      <DayHeader action={<HeaderActions navigation={navigation} today={today} />} date={new Date()} />
      <StaleNotice query={today.staleQueries} />

      {today.editing ? (
        <View className="w-full self-center" style={{ maxWidth: REORDER_WIDTH }}>
          <TodayReorderList onMove={today.moveWidget} onReset={today.resetWidgets} order={today.order} />
        </View>
      ) : (
        <HomeColumns navigation={navigation} today={today} />
      )}

      <TodayHouseholdSheet navigation={navigation} today={today} />
    </Screen>
  );
}
