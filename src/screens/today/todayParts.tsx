import { ReactNode } from "react";
import { TodayBirthdayWidget } from "../../components/birthdays/TodayBirthdayWidget";
import { TodayCanteenWidget } from "../../components/canteen/TodayCanteenWidget";
import { TodayCocWidget } from "../../components/coc/TodayCocWidget";
import { TodayBrushingWidget } from "../../components/health/TodayBrushingWidget";
import { TodayHealthWidget } from "../../components/health/TodayHealthWidget";
import { TodaySleepWidget } from "../../components/health/TodaySleepWidget";
import { TodayStepsWidget } from "../../components/health/TodayStepsWidget";
import { HouseholdTaskDetailSheet } from "../../components/household/HouseholdTaskDetailSheet";
import { TodayHouseholdWidget } from "../../components/household/TodayHouseholdWidget";
import { TodayLecturesWidget } from "../../components/lectures/TodayLecturesWidget";
import { TodayNewsWidget } from "../../components/news/TodayNewsWidget";
import { TodayNotesWidget } from "../../components/notes/TodayNotesWidget";
import { TodayServerWidget } from "../../components/server/TodayServerWidget";
import { TodayWidgetGrid } from "../../components/today/TodayWidget";
import { TodayTischtennisWidget } from "../../components/tischtennis/TodayTischtennisWidget";
import { TodayTransitWidget } from "../../components/transit/TodayTransitWidget";
import { TodayUniWidget } from "../../components/uni/TodayUniWidget";
import { StateView } from "../../components/ui/StateView";
import { TodayWatchlistWidget } from "../../components/watchlist/TodayWatchlistWidget";
import { TodayWeatherWidget } from "../../components/weather/TodayWeatherWidget";
import { HomeWidgetId } from "../../utils/homeLayout";
import { openNewsItem } from "../../utils/news";
import { TodayNavigation, TodayScreenState } from "./useTodayScreen";

type TodayPartProps = { navigation: TodayNavigation; today: TodayScreenState };

/** Loading and error page of Heute, null once there is something to show. */
export function todayLoadState({ dashboard }: TodayScreenState): ReactNode {
  if (dashboard.isLoading) return <StateView title="Dashboard wird geladen" type="loading" />;
  if (dashboard.isError && !dashboard.data) {
    return <StateView actionLabel="Erneut versuchen" message={dashboard.error.message} onAction={() => void dashboard.refetch()} title="Dashboard konnte nicht geladen werden" type="error" />;
  }
  return null;
}

/** The movable widgets of Heute, by id. */
export function homeWidgets({ navigation, today }: TodayPartProps): Record<HomeWidgetId, () => ReactNode> {
  const { household } = today;

  return {
    brushing: () => <TodayBrushingWidget onOpen={() => navigation.navigate("Brushing")} />,
    canteen: () => <TodayCanteenWidget onPress={() => navigation.navigate("Canteen")} />,
    coc: () => <TodayCocWidget onPress={() => navigation.navigate("Coc")} />,
    health: () => <TodayHealthWidget onOpen={() => navigation.navigate("Health")} />,
    household: () => (
      <TodayHouseholdWidget
        completing={household.completing}
        onComplete={household.complete}
        onCreate={() => navigation.navigate("Household", { create: true })}
        onOpen={household.select}
        onShowAll={() => navigation.navigate("Household")}
        tasks={household.tasks}
      />
    ),
    lectures: () => <TodayLecturesWidget onOpen={() => navigation.navigate("Lectures")} />,
    news: () => <TodayNewsWidget onOpenItem={(item) => openNewsItem(navigation, item)} onShowAll={() => navigation.navigate("News")} />,
    notes: () => (
      <TodayNotesWidget notes={today.pinnedNotes} onCreate={() => navigation.navigate("NoteEditor")} onOpen={(note) => navigation.navigate("NoteDetail", { noteId: note.id })} onShowAll={() => navigation.navigate("NotesList")} />
    ),
    sleep: () => <TodaySleepWidget onOpen={() => navigation.navigate("Sleep")} />,
    steps: () => <TodayStepsWidget onOpen={() => navigation.navigate("Steps")} />,
    server: () => <TodayServerWidget onPress={() => navigation.navigate("Server")} />,
    tischtennis: () => <TodayTischtennisWidget onPress={() => navigation.navigate("Tischtennis")} />,
    uni: () => <TodayUniWidget onOpen={() => navigation.navigate("Uni")} />,
    watchlist: () => <TodayWatchlistWidget onCreate={() => navigation.navigate("Watchlist", { create: true })} onPress={() => navigation.navigate("Watchlist")} />
  };
}

/** Bus und Bahn. `wide` spans the row and shows two departures side by side. */
export function TodayTransit({ navigation, today, wide }: TodayPartProps & { wide: boolean }) {
  const { transit } = today;

  return (
    <TodayTransitWidget
      departures={transit.departures}
      emptyText={transit.emptyText}
      loading={transit.loading}
      onPress={() => navigation.navigate("Transit")}
      placeName={transit.placeName}
      walkMinutes={transit.walkMinutes}
      wide={wide}
    />
  );
}

/** The birthday tile, nothing while nobody has one. */
export function TodayBirthday({ navigation, today }: TodayPartProps) {
  const { hasBirthday, soonBirthdays } = today;
  if (!hasBirthday) return null;

  return <TodayBirthdayWidget onCreate={() => navigation.navigate("Birthdays", { create: true })} onPress={() => navigation.navigate("Birthdays")} today={soonBirthdays.today} tomorrow={soonBirthdays.tomorrow} />;
}

/** Bus und Bahn next to a birthday, full width when nobody has one. */
export function TodayTravelRow({ navigation, today }: TodayPartProps) {
  return (
    <TodayWidgetGrid>
      <TodayTransit navigation={navigation} today={today} wide={!today.hasBirthday} />
      <TodayBirthday navigation={navigation} today={today} />
    </TodayWidgetGrid>
  );
}

export function TodayWeather({ navigation }: { navigation: TodayNavigation }) {
  return <TodayWeatherWidget onPress={() => navigation.navigate("Weather")} />;
}

/** The detail sheet of a routine opened from the Haushalt widget. */
export function TodayHouseholdSheet({ navigation, today }: TodayPartProps) {
  const { household } = today;

  return (
    <HouseholdTaskDetailSheet
      loading={Boolean(household.selected && household.completing.has(household.selected.id))}
      onClose={() => household.select(null)}
      onComplete={household.complete}
      onDelete={household.remove}
      onEdit={(task) => {
        household.select(null);
        navigation.navigate("Household", { editTaskId: task.id });
      }}
      task={household.selected}
    />
  );
}
