import { View } from "react-native";
import { LANE_FILTERS, TodosScreenState, TodosViewMode } from "../../../screens/todos/useTodosScreen";
import { Button } from "../../ui/Button";
import { Chip, ChipRow } from "../../ui/Chip";
import { CalendarDays, ChevronLeft, ChevronRight, ListTodo, Plus, Search, X } from "../../ui/icons";
import { IconButton } from "../../ui/IconButton";
import { SearchField } from "../../ui/SearchField";
import { Segmented } from "../../ui/Segmented";
import { StaleNotice } from "../../ui/StaleNotice";
import { Text } from "../../ui/Text";
import { laneIcon, laneShortName } from "../lanes";

const VIEW_OPTIONS: { icon: typeof CalendarDays; label: string; value: TodosViewMode }[] = [
  { icon: CalendarDays, label: "Kalender", value: "calendar" },
  { icon: ListTodo, label: "Liste", value: "list" }
];

export type MonthControls = { move: (direction: -1 | 1) => void; title: string; today: () => void };

/** The head of Todos in the Windows app: title, view switch, new todo, the lane filter and, for the calendar, the month. */
export function TodosToolbar({ month, screen }: { month: MonthControls; screen: TodosScreenState }) {
  const { lane, laneCount, query, searchOpen, setLane, setQuery, setShowAdd, setView, summary, todos, toggleSearch, view } = screen;

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap items-center gap-3">
        <Text variant="h2">Todos</Text>
        <Text className="min-w-0 flex-1 pt-1.5" numberOfLines={1} tone="muted" variant="body">
          {summary}
        </Text>
        <IconButton accessibilityLabel={searchOpen ? "Suche schließen" : "Todos durchsuchen"} active={searchOpen} icon={searchOpen ? X : Search} onPress={toggleSearch} tone="plain" />
        <View className="w-56">
          <Segmented onChange={setView} options={VIEW_OPTIONS} value={view} />
        </View>
        <Button icon={Plus} onPress={() => setShowAdd(true)} size="sm">
          Neues Todo
        </Button>
      </View>
      <StaleNotice query={todos} />
      {searchOpen ? <SearchField autoFocus onChangeText={setQuery} placeholder="Todos durchsuchen" value={query} /> : null}

      <View className="min-h-11 flex-row flex-wrap items-center justify-between gap-2">
        <ChipRow>
          {LANE_FILTERS.map((key) => (
            <Chip active={lane === key} count={laneCount(key)} icon={laneIcon(key)} key={key} label={laneShortName(key)} onPress={() => setLane(key)} />
          ))}
        </ChipRow>
        {view === "calendar" ? (
          <View className="ml-auto flex-row items-center gap-1">
            <IconButton accessibilityLabel="Voriger Monat" icon={ChevronLeft} onPress={() => month.move(-1)} tone="plain" />
            <Text className="min-w-36 text-center" variant="h6">
              {month.title}
            </Text>
            <IconButton accessibilityLabel="Nächster Monat" icon={ChevronRight} onPress={() => month.move(1)} tone="plain" />
            <Button onPress={month.today} size="sm" variant="secondary">
              Heute
            </Button>
          </View>
        ) : null}
      </View>
    </View>
  );
}
