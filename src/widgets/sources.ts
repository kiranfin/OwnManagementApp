import type { QueryKey } from "@tanstack/react-query";
import { birthdaysApi } from "../api/birthdays.api";
import { canteenApi } from "../api/canteen.api";
import { dashboardApi } from "../api/dashboard.api";
import { householdApi } from "../api/household.api";
import { notesApi } from "../api/notes.api";
import { nutritionApi } from "../api/nutrition.api";
import { shoppingApi } from "../api/shopping.api";
import { todosApi } from "../api/todos.api";
import { transitApi } from "../api/transit.api";
import { uniApi } from "../api/uni.api";
import { watchlistApi } from "../api/watchlist.api";
import { weatherApi } from "../api/weather.api";
import { useCanteenSettingsStore } from "../store/canteen.store";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { clubScheduleKey, ClubSchedule } from "../hooks/useTischtennis";
import { useTischtennisStore } from "../store/tischtennis.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../store/weather.store";
import { ActivityDay, Birthday, CanteenDay, CanteenPriceGroup, HouseholdTask, Note, NutritionDay, NutritionProfileResponse, ShoppingList, SleepNight, TodayDashboard, Todo, TransitOverview, UniEventsAnswer, UniToday, WatchItem, WeatherForecast } from "../types";
import { defaultCanteenDate } from "../utils/canteen";
import { shiftDay, todayDay } from "../utils/nutritionDay";
import { sleepKey } from "../utils/sleepCache";
import { currentSeason } from "../utils/tischtennis";
import { matchesToTodos } from "../utils/tischtennisCalendar";
import { startOfWeek, weekRange } from "../utils/uni";
import { Cached, loadFresh, readCached, readNewest } from "./cache";
import { readLastLocation } from "./lastLocation";
import { currentToken } from "./session";

/** One query a widget shows: its key (the same the app uses, so both share the cache) and how to fetch it. */
export type Source<T> = { fetch: () => Promise<T>; key: QueryKey };

export const readSource = <T>(source: Source<T>) => readCached<T>(source.key);
export const loadSource = <T>(source: Source<T>) => loadFresh(source.key, source.fetch);

export const todosSource = (userId: string): Source<Todo[]> => ({ fetch: () => todosApi.list(currentToken()), key: ["todos", userId] });

export const dashboardSource = (userId: string): Source<TodayDashboard> => ({
  fetch: () => dashboardApi.today(currentToken()),
  key: ["dashboard", "today", userId]
});

export const birthdaysSource = (userId: string): Source<Birthday[]> => ({ fetch: () => birthdaysApi.list(currentToken()), key: ["birthdays", userId] });

export const householdSource = (userId: string): Source<HouseholdTask[]> => ({ fetch: () => householdApi.list(currentToken()), key: ["household", userId] });

export const watchlistSource = (userId: string): Source<WatchItem[]> => ({ fetch: () => watchlistApi.list(currentToken()), key: ["watchlist", userId] });

/** The note list without filters, the entry the Notizen screen opens with. */
export const notesSource = (userId: string): Source<Note[]> => ({ fetch: () => notesApi.list(currentToken()), key: ["notes", userId, {}] });

/** What Heute shows about the semester. Same key as the app's `useUniToday`. */
export const uniTodaySource = (userId: string): Source<UniToday> => ({ fetch: () => uniApi.today(currentToken()), key: ["uni", "today", userId] });

/** The dates of the current week from Monday, the same request and key as the Woche tab of the Uni screen. */
export const uniWeekSource = (userId: string, now: Date): Source<UniEventsAnswer> => {
  const { from, to } = weekRange(startOfWeek(now));
  return { fetch: () => uniApi.events(currentToken(), from, to), key: ["uni", "events", userId, from] };
};

/** The Health diary of today. Same key as the app, so both share the cache. */
export const nutritionDaySource = (userId: string, now: Date): Source<NutritionDay> => {
  const day = todayDay(now);
  return { fetch: () => nutritionApi.day(currentToken(), day), key: ["nutrition", userId, "day", day] };
};

/** Steps of the last seven days up to today, for the week bars of the Schritte widget. */
export const stepsWeekSource = (userId: string, now: Date): Source<ActivityDay[]> => {
  const to = todayDay(now);
  const from = shiftDay(to, -6);
  return { fetch: () => nutritionApi.activity(currentToken(), from, to), key: ["nutrition", userId, "activity", from, to] };
};

/** Goals of the Health profile, where the sleep goal lives. Same key as the app's `useNutritionProfile`. */
export const nutritionProfileSource = (userId: string): Source<NutritionProfileResponse> => ({
  fetch: () => nutritionApi.profile(currentToken()),
  key: ["nutrition", userId, "profile"]
});

/**
 * The matches of the teams chosen for the calendar, from the schedule the app last loaded. Never a request: the shared
 * backend asks myTischtennis for each one.
 */
export async function readCalendarMatches(now: Date): Promise<Todo[]> {
  if (!useTischtennisStore.persist.hasHydrated()) await useTischtennisStore.persist.rehydrate();
  const { calendarTeams, club } = useTischtennisStore.getState();
  if (!club || !calendarTeams.length) return [];
  const schedule = readCached<ClubSchedule>(clubScheduleKey(club, currentSeason(now))).data;
  return schedule ? matchesToTodos(schedule.matches, calendarTeams) : [];
}

/** Nights of the last seven wake days up to today, for the Schlaf widget. */
export const sleepWeekSource = (userId: string, now: Date): Source<SleepNight[]> => {
  const to = todayDay(now);
  const from = shiftDay(to, -6);
  return { fetch: () => nutritionApi.sleep(currentToken(), from, to), key: sleepKey(userId, from, to) };
};

/**
 * The next Mensa day with a menu (today, or the next day after closing time or at the weekend), for the chosen Mensa.
 * `day` is null when nothing is published. The Mensa and price group are read from the device first.
 */
export async function canteenSource(now: Date): Promise<Source<{ day: CanteenDay | null }> & { priceGroup: CanteenPriceGroup }> {
  await useCanteenSettingsStore.persist.rehydrate();
  const { locationId, priceGroup } = useCanteenSettingsStore.getState();
  const date = defaultCanteenDate(now);
  return {
    fetch: () => canteenApi.upcoming(currentToken(), locationId, date),
    key: ["canteen", "upcoming", locationId, date],
    priceGroup
  };
}

/**
 * Einkauf. While changes wait in the outbox the cached lists are kept as they are: a fetch would overwrite them with
 * the state of the backend, which does not have them yet (the app does the same in `useShoppingActions`).
 */
export const shoppingSource = (userId: string): Source<ShoppingList[]> => {
  const key: QueryKey = ["shopping-lists", userId];
  return {
    fetch: async () => {
      await useShoppingOutboxStore.persist.rehydrate();
      const waiting = useShoppingOutboxStore.getState().ops.length > 0;
      return (waiting ? readCached<ShoppingList[]>(key).data : undefined) ?? shoppingApi.lists(currentToken());
    },
    key
  };
};

/** Hours of forecast the Heute card asks for, so a widget load and the app share one cache entry. The widget shows 6. */
const FORECAST_HOURS = 24;

/**
 * The forecast of the location chosen in the weather module. The settings are read from the device first. `read`
 * takes the newest forecast of that location any screen loaded (Heute asks for 24 hours, Wetter for 72), so the
 * widget has data as soon as the app showed the weather once.
 */
export async function weatherSource(userId: string): Promise<Source<WeatherForecast> & { place: string; read: () => Cached<WeatherForecast> }> {
  await useWeatherSettingsStore.persist.rehydrate();
  const location = selectActiveWeatherLocation(useWeatherSettingsStore.getState());
  const place: QueryKey = ["weather", "forecast", userId, location.latitude, location.longitude];
  return {
    fetch: () => weatherApi.forecast(currentToken(), { forecastHours: FORECAST_HOURS, label: location.label, latitude: location.latitude, longitude: location.longitude }),
    key: [...place, FORECAST_HOURS],
    place: location.name,
    read: () => readNewest<WeatherForecast>(place)
  };
}

/** How old departures in memory may be to be drawn without a request. The app polls every 45 seconds while it is open. */
const TRANSIT_MAX_AGE_MS = 10 * 60 * 1000;

/**
 * Departures the app (Heute, Bus und Bahn) or the widget loaded in the last minutes. Only in memory, never on the
 * device, and nothing older than `TRANSIT_MAX_AGE_MS`: a stale departure is worse than none.
 */
export function readRecentTransit(userId: string, now: Date): Cached<TransitOverview> {
  const recent = readNewest<TransitOverview>(["transit", "overview"], (key) => key.includes(userId));
  const fresh = recent.updatedAt !== null && now.getTime() - recent.updatedAt <= TRANSIT_MAX_AGE_MS;
  return fresh ? recent : { data: undefined, offline: false, updatedAt: null };
}

/** Departures near the last position the app read. Never saved on the device, a stale departure is worse than none. */
export async function transitSource(userId: string): Promise<Source<TransitOverview>> {
  const coords = await readLastLocation();
  return {
    fetch: () => transitApi.overview(currentToken(), coords ?? undefined),
    key: ["transit", "overview", "widget", userId, coords?.latitude, coords?.longitude]
  };
}

/** Several sources as one: the data of each, offline when any fetch failed, updated at the oldest time. */
export function combineCached(parts: Cached<unknown>[]) {
  const times = parts.map((part) => part.updatedAt).filter((time): time is number => time !== null);
  return { offline: parts.some((part) => part.offline), updatedAt: times.length ? Math.min(...times) : null };
}
