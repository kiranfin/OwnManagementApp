import { useQuery } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { householdApi } from "../api/household.api";
import { todosApi } from "../api/todos.api";
import { useAuthStore } from "../store/auth.store";
import { useNotificationSettingsStore } from "../store/notification.store";
import { HouseholdTask, Todo } from "../types";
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
  if (todo.status !== "OPEN") return null;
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

  useEffect(() => {
    let cancelled = false;

    async function syncNotifications() {
      if (!settingsReady) return;

      const shouldScheduleTodos = enabled && todosEnabled && Boolean(todos.data);
      const shouldScheduleHousehold = enabled && householdEnabled && Boolean(household.data);

      if (!token || (!shouldScheduleTodos && !shouldScheduleHousehold)) {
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
        ...(shouldScheduleHousehold ? buildHouseholdRequests(household.data ?? []) : [])
      ];

      await Promise.all(requests.map((request) => Notifications.scheduleNotificationAsync(request)));
    }

    syncNotifications().catch((error) => {
      console.warn("Notifications konnten nicht geplant werden", error);
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, household.data, householdEnabled, settingsReady, todos.data, todosEnabled, token, userId]);

  return null;
}
