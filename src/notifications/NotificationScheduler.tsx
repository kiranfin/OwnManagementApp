import { useQuery } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { birthdaysApi } from "../api/birthdays.api";
import { householdApi } from "../api/household.api";
import { todosApi } from "../api/todos.api";
import { useAuthStore } from "../store/auth.store";
import { useNotificationSettingsStore } from "../store/notification.store";
import { Birthday, HouseholdTask, Todo } from "../types";
import { nextOccurrence } from "../utils/birthdays";
import { addDays, normalizeTime, startOfDay } from "../utils/todoDates";
import { dueReminderChannelId, ensureNotificationChannel, ensureNotificationPermissions } from "./permissions";

const notificationOwner = "own-management-due-reminder";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

function parseHouseholdDueAt(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Custom reminder time if set, otherwise the todo's start. */
function todoNotificationDate(todo: Todo) {
  if (todo.status !== "OPEN" || todo.reminderEnabled === false) return null;
  const value = todo.reminderAt ?? todo.startAt;
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function todoNotificationBody(todo: Todo) {
  if (!todo.reminderAt || !todo.startAt) return "Das Todo startet jetzt.";
  const startAt = new Date(todo.startAt);
  return `Startet um ${startAt.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}.`;
}

function buildTodoRequests(todos: Todo[]) {
  return todos.flatMap((todo) => {
    const date = todoNotificationDate(todo);
    if (!date || date <= new Date()) return [];

    return [
      {
        content: {
          body: todoNotificationBody(todo),
          data: { itemId: todo.id, module: "todos", owner: notificationOwner },
          sound: "default" as const,
          title: todo.title
        },
        identifier: `todo-start-${todo.id}`,
        trigger: {
          channelId: dueReminderChannelId,
          date,
          type: Notifications.SchedulableTriggerInputTypes.DATE
        }
      }
    ];
  });
}

function buildHouseholdRequests(tasks: HouseholdTask[]) {
  return tasks.flatMap((task) => {
    const date = parseHouseholdDueAt(task.nextDueAt);
    if (!date || date <= new Date()) return [];

    return [
      {
        content: {
          body: "Eine Haushaltsaufgabe ist fällig.",
          data: { itemId: task.id, module: "household", owner: notificationOwner },
          sound: "default" as const,
          title: task.title
        },
        identifier: `household-due-${task.id}`,
        trigger: {
          channelId: dueReminderChannelId,
          date,
          type: Notifications.SchedulableTriggerInputTypes.DATE
        }
      }
    ];
  });
}

/**
 * iOS keeps at most 64 pending local notifications and todos and household share that budget,
 * so only the nearest birthdays are scheduled. The scheduler re-runs on every app start and data change,
 * so later ones get scheduled as they come closer.
 */
const MAX_BIRTHDAY_NOTIFICATIONS = 30;

/** Next occurrence of the birthday at `time` ("HH:mm"). If that moment already passed today, it is next year's. */
function birthdayNotificationDate(birthday: Birthday, time: string, now: Date) {
  const [hours, minutes] = normalizeTime(time, "09:00").split(":").map(Number);
  const atTime = (day: Date) => {
    const date = new Date(day);
    date.setHours(hours, minutes, 0, 0);
    return date;
  };

  const first = atTime(nextOccurrence(birthday, now));
  return first > now ? first : atTime(nextOccurrence(birthday, addDays(startOfDay(now), 1)));
}

function buildBirthdayRequests(birthdays: Birthday[], time: string) {
  const now = new Date();

  return birthdays
    .map((birthday) => ({ birthday, date: birthdayNotificationDate(birthday, time, now) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_BIRTHDAY_NOTIFICATIONS)
    .map(({ birthday, date }) => {
      const age = birthday.year === null ? null : date.getFullYear() - birthday.year;

      return {
        content: {
          body: age !== null && age > 0 ? `Wird heute ${age}.` : "Denk dran zu gratulieren.",
          data: { itemId: birthday.id, module: "birthdays", owner: notificationOwner },
          sound: "default" as const,
          title: `${birthday.name} hat heute Geburtstag`
        },
        identifier: `birthday-${birthday.id}-${date.getFullYear()}`,
        trigger: {
          channelId: dueReminderChannelId,
          date,
          type: Notifications.SchedulableTriggerInputTypes.DATE
        }
      };
    });
}

async function cancelOwnScheduledNotifications() {
  const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
  const ownNotifications = scheduledNotifications.filter((notification) => notification.content.data?.owner === notificationOwner);

  await Promise.all(ownNotifications.map((notification) => Notifications.cancelScheduledNotificationAsync(notification.identifier)));
}

export function NotificationScheduler() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const enabled = useNotificationSettingsStore((state) => state.enabled);
  const settingsReady = useNotificationSettingsStore((state) => state.hasHydrated);
  const householdEnabled = useNotificationSettingsStore((state) => state.householdEnabled);
  const todosEnabled = useNotificationSettingsStore((state) => state.todosEnabled);
  const birthdaysEnabled = useNotificationSettingsStore((state) => state.birthdaysEnabled);
  const birthdayTime = useNotificationSettingsStore((state) => state.birthdayTime);
  const shouldLoadBirthdays = Boolean(settingsReady && token && userId && enabled && birthdaysEnabled);
  const shouldLoadTodos = Boolean(settingsReady && token && userId && enabled && todosEnabled);
  const shouldLoadHousehold = Boolean(settingsReady && token && userId && enabled && householdEnabled);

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

  useEffect(() => {
    let cancelled = false;

    async function syncNotifications() {
      if (!settingsReady) return;

      const shouldScheduleTodos = enabled && todosEnabled && Boolean(todos.data);
      const shouldScheduleHousehold = enabled && householdEnabled && Boolean(household.data);

      const shouldScheduleBirthdays = enabled && birthdaysEnabled && Boolean(birthdays.data);

      if (!token || (!shouldScheduleTodos && !shouldScheduleHousehold && !shouldScheduleBirthdays)) {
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
        ...(shouldScheduleTodos ? buildTodoRequests(todos.data ?? []) : []),
        ...(shouldScheduleHousehold ? buildHouseholdRequests(household.data ?? []) : []),
        ...(shouldScheduleBirthdays ? buildBirthdayRequests(birthdays.data ?? [], birthdayTime) : [])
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
    household.data,
    householdEnabled,
    settingsReady,
    todos.data,
    todosEnabled,
    token,
    userId
  ]);

  return null;
}
