import { useQuery } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { birthdaysApi } from "../api/birthdays.api";
import { householdApi } from "../api/household.api";
import { todosApi } from "../api/todos.api";
import { watchlistApi } from "../api/watchlist.api";
import { useNutritionDay } from "../hooks/useNutritionDay";
import { useAuthStore } from "../store/auth.store";
import { todayDay } from "../utils/nutritionDay";
import { useNotificationSettingsStore } from "../store/notification.store";
import { useNotificationSnoozeStore } from "../store/notificationSnooze.store";
import { ensureNotificationChannel, ensureNotificationPermissions } from "./permissions";
import { buildBirthdayRequests } from "./requests/birthdayRequests";
import { notificationOwner } from "./requests/dateRequest";
import { buildHealthRequests } from "./requests/healthRequests";
import { buildHouseholdRequests } from "./requests/householdRequests";
import { buildTodoRequests } from "./requests/todoRequests";
import { buildWatchlistRequests } from "./requests/watchlistRequests";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

async function cancelOwnScheduledNotifications() {
  const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
  const ownNotifications = scheduledNotifications.filter((notification) => notification.content.data?.owner === notificationOwner);

  await Promise.all(ownNotifications.map((notification) => Notifications.cancelScheduledNotificationAsync(notification.identifier)));
}

export function NotificationScheduler() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const enabled = useNotificationSettingsStore((state) => state.enabled);
  const settingsLoaded = useNotificationSettingsStore((state) => state.hasHydrated);
  const snoozesLoaded = useNotificationSnoozeStore((state) => state.hasHydrated);
  const settingsReady = settingsLoaded && snoozesLoaded;
  const snoozes = useNotificationSnoozeStore((state) => state.snoozes);
  const householdEnabled = useNotificationSettingsStore((state) => state.householdEnabled);
  const todosEnabled = useNotificationSettingsStore((state) => state.todosEnabled);
  const birthdaysEnabled = useNotificationSettingsStore((state) => state.birthdaysEnabled);
  const birthdayTime = useNotificationSettingsStore((state) => state.birthdayTime);
  const watchlistEnabled = useNotificationSettingsStore((state) => state.watchlistEnabled);
  const watchlistTime = useNotificationSettingsStore((state) => state.watchlistTime);
  const health = useNotificationSettingsStore((state) => state.health);
  const healthEnabled = health.water.enabled || health.meals.enabled;
  const shouldLoadBirthdays = Boolean(settingsReady && token && userId && enabled && birthdaysEnabled);
  const shouldLoadTodos = Boolean(settingsReady && token && userId && enabled && todosEnabled);
  const shouldLoadHousehold = Boolean(settingsReady && token && userId && enabled && householdEnabled);
  const shouldLoadWatchlist = Boolean(settingsReady && token && userId && enabled && watchlistEnabled);

  const todos = useQuery({
    enabled: shouldLoadTodos,
    queryFn: () => todosApi.list(token ?? ""),
    queryKey: ["todos", userId]
  });

  const household = useQuery({
    enabled: shouldLoadHousehold,
    queryFn: () => householdApi.list(token ?? ""),
    queryKey: ["household", userId]
  });

  const birthdays = useQuery({
    enabled: shouldLoadBirthdays,
    queryFn: () => birthdaysApi.list(token ?? ""),
    queryKey: ["birthdays", userId]
  });

  // Same key as useWatchlistData, so the cache is shared with the Watchlist screen.
  const watchlist = useQuery({
    enabled: shouldLoadWatchlist,
    queryFn: () => watchlistApi.list(token ?? ""),
    queryKey: ["watchlist", userId]
  });

  // Same key as the Health screen. The diary decides which reminders of today are still needed.
  const healthDay = useNutritionDay(todayDay(), enabled && healthEnabled);

  useEffect(() => {
    let cancelled = false;

    async function syncNotifications() {
      if (!settingsReady) return;

      const shouldScheduleTodos = enabled && todosEnabled && Boolean(todos.data);
      const shouldScheduleHousehold = enabled && householdEnabled && Boolean(household.data);

      const shouldScheduleBirthdays = enabled && birthdaysEnabled && Boolean(birthdays.data);
      const shouldScheduleWatchlist = enabled && watchlistEnabled && Boolean(watchlist.data);
      const shouldScheduleHealth = enabled && healthEnabled;

      if (!token || (!shouldScheduleTodos && !shouldScheduleHousehold && !shouldScheduleBirthdays && !shouldScheduleWatchlist && !shouldScheduleHealth)) {
        await cancelOwnScheduledNotifications();
        return;
      }

      const permitted = await ensureNotificationPermissions();
      if (!permitted || cancelled) return;

      await ensureNotificationChannel();
      if (cancelled) return;

      await cancelOwnScheduledNotifications();
      if (cancelled) return;

      const requests = [
        ...(shouldScheduleTodos ? buildTodoRequests(todos.data ?? [], snoozes) : []),
        ...(shouldScheduleHousehold ? buildHouseholdRequests(household.data ?? [], userId, snoozes) : []),
        ...(shouldScheduleBirthdays ? buildBirthdayRequests(birthdays.data ?? [], birthdayTime) : []),
        ...(shouldScheduleWatchlist ? buildWatchlistRequests(watchlist.data ?? [], watchlistTime) : []),
        ...(shouldScheduleHealth ? buildHealthRequests(health, healthDay.data, snoozes) : [])
      ];

      await Promise.all(requests.map((request) => Notifications.scheduleNotificationAsync(request)));
    }

    syncNotifications().catch((error) => {
      console.warn("Notifications konnten nicht geplant werden", error);
    });

    return () => {
      cancelled = true;
    };
  }, [
    birthdays.data,
    birthdaysEnabled,
    birthdayTime,
    enabled,
    health,
    healthDay.data,
    healthEnabled,
    household.data,
    householdEnabled,
    settingsReady,
    snoozes,
    todos.data,
    todosEnabled,
    token,
    userId,
    watchlist.data,
    watchlistEnabled,
    watchlistTime
  ]);

  return null;
}
