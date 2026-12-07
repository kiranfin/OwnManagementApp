import type { QueryKey } from "@tanstack/react-query";
import { birthdaysApi } from "../api/birthdays.api";
import { canteenApi } from "../api/canteen.api";
import { dashboardApi } from "../api/dashboard.api";
import { householdApi } from "../api/household.api";
import { notesApi } from "../api/notes.api";
import { shoppingApi } from "../api/shopping.api";
import { todosApi } from "../api/todos.api";
import { transitApi } from "../api/transit.api";
import { watchlistApi } from "../api/watchlist.api";
import { weatherApi } from "../api/weather.api";
import { useCanteenSettingsStore } from "../store/canteen.store";
import { useShoppingOutboxStore } from "../store/shoppingOutbox.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../store/weather.store";
import { Birthday, CanteenDay, CanteenPriceGroup, HouseholdTask, Note, ShoppingList, TodayDashboard, Todo, TransitOverview, WatchItem, WeatherForecast } from "../types";
import { defaultCanteenDate } from "../utils/canteen";
import { Cached, loadFresh, readCached } from "./cache";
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

/** Hours of forecast the app asks for by default, so the widget shares that cache entry. */
const FORECAST_HOURS = 48;

/** The forecast of the location chosen in the weather module. The settings are read from the device first. */
export async function weatherSource(userId: string): Promise<Source<WeatherForecast> & { place: string }> {
  await useWeatherSettingsStore.persist.rehydrate();
  const location = selectActiveWeatherLocation(useWeatherSettingsStore.getState());
  return {
    fetch: () => weatherApi.forecast(currentToken(), { forecastHours: FORECAST_HOURS, label: location.label, latitude: location.latitude, longitude: location.longitude }),
    key: ["weather", "forecast", userId, location.latitude, location.longitude, FORECAST_HOURS],
    place: location.name
  };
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
