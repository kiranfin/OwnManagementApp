import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { NotificationRequest, NotificationRequestInput, NotificationResponse } from "expo-notifications";
import { useSyncExternalStore } from "react";
import { isDesktop } from "./desktop";

/**
 * Stands in for `expo-notifications` in the web build (see `metro.config.js`), with only what the app uses. In the Windows
 * app Rust keeps the planned reminders and shows them as Windows notifications (`src-tauri/src/reminders.rs`). A plain
 * browser (`npm run web`) reminds of nothing. Push messages and background tasks do not exist on either.
 */

export const DEFAULT_ACTION_IDENTIFIER = "expo.modules.notifications.actions.DEFAULT";
export const SchedulableTriggerInputTypes = { DATE: "date" } as const;
export const AndroidImportance = { DEFAULT: 5 } as const;
export const IosAuthorizationStatus = { PROVISIONAL: 3 } as const;

/** Sent by Rust when a notification was pressed. */
const RESPONSE_EVENT = "reminder-response";

type CategoryAction = { buttonTitle: string; identifier: string; options?: { opensAppToForeground?: boolean } };

type Press = { actionIdentifier: string; delivery: number; request: NotificationRequest };

/** Buttons of each category, filled by `registerNotificationCategories`. */
const categories = new Map<string, CategoryAction[]>();

const permission = () => ({ granted: isDesktop, status: isDesktop ? "granted" : "denied" });

export const getPermissionsAsync = async () => permission();
export const requestPermissionsAsync = async () => permission();
export const setNotificationHandler = () => undefined;
export const setNotificationChannelAsync = async () => null;
export const registerTaskAsync = async () => null;
export const addNotificationReceivedListener = () => ({ remove: () => undefined });
/** Windows takes a pressed notification away by itself. */
export const dismissNotificationAsync = async () => undefined;

export async function getExpoPushTokenAsync(): Promise<{ data: string }> {
  throw new Error("Push messages do not exist in the Windows app");
}

export async function setNotificationCategoryAsync(identifier: string, actions: CategoryAction[]) {
  categories.set(identifier, actions);
}

/** When the trigger has a date it is due then, without one at once. */
function dueAt(trigger: NotificationRequestInput["trigger"]) {
  return trigger && "date" in trigger ? new Date(trigger.date).getTime() : Date.now();
}

export async function scheduleNotificationAsync({ content, identifier = crypto.randomUUID(), trigger }: NotificationRequestInput) {
  if (!isDesktop) return identifier;

  const actions = categories.get(content.categoryIdentifier ?? "") ?? [];
  const reminder = {
    at: dueAt(trigger),
    body: content.body ?? "",
    buttons: actions.map((action) => ({ foreground: action.options?.opensAppToForeground ?? true, id: action.identifier, label: action.buttonTitle })),
    identifier,
    request: { content, identifier, trigger },
    title: content.title ?? ""
  };
  await invoke("reminder_schedule", { reminder });
  return identifier;
}

export async function cancelScheduledNotificationAsync(identifier: string) {
  if (isDesktop) await invoke("reminder_cancel", { identifier });
}

export async function getAllScheduledNotificationsAsync(): Promise<NotificationRequest[]> {
  return isDesktop ? invoke<NotificationRequest[]>("reminder_list") : [];
}

let lastResponse: NotificationResponse | null = null;
const subscribers = new Set<() => void>();
let listening = false;

/** A reminder that comes back keeps its identifier, the suffix tells the two presses apart. */
function toResponse({ actionIdentifier, delivery, request }: Press) {
  return { actionIdentifier, notification: { date: delivery, request: { ...request, identifier: `${request.identifier}#${delivery}` } } };
}

async function takePresses() {
  for (;;) {
    const press = await invoke<Press | null>("reminder_take_press");
    if (!press) return;
    lastResponse = toResponse(press);
    subscribers.forEach((notify) => notify());
    // Lets the app react to this press before the next one replaces it.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

function report(error: unknown) {
  console.warn("Benachrichtigung konnte nicht gelesen werden", error);
}

function subscribe(notify: () => void) {
  subscribers.add(notify);
  if (isDesktop && !listening) {
    listening = true;
    // Also reads what was pressed before the app was ready.
    listen(RESPONSE_EVENT, () => void takePresses().catch(report))
      .then(takePresses)
      .catch(report);
  }
  return () => {
    subscribers.delete(notify);
  };
}

export function useLastNotificationResponse() {
  return useSyncExternalStore(subscribe, () => lastResponse);
}
