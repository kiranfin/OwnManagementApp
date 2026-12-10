import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { NutritionDay } from "../types";
import { formatKm, formatSteps, stepsKm } from "../utils/steps";
import { dueReminderChannelId, getNotificationPermissionStatus } from "./permissions";

/** The last day a "goal reached" notification was shown, so every day gets at most one. */
const NOTIFIED_DAY_KEY = "step-goal-notified-day";

/** True when the steps of `day` reached a goal that wants a notification and none was shown for that day yet. */
export function shouldNotifyStepGoal(goal: NutritionDay["goal"], steps: number, day: string, lastNotifiedDay: string | null) {
  return goal.stepGoalNotify && goal.steps > 0 && steps >= goal.steps && lastNotifiedDay !== day;
}

/**
 * Shows "Schrittziel geschafft" once a day, right when a read of the steps (app or homescreen widget) first passes
 * the goal. The day is stored before the notification is shown, so two reads at the same time cannot both show one.
 */
export async function notifyStepGoalOnce(goal: NutritionDay["goal"], steps: number, day: string) {
  const lastNotifiedDay = await AsyncStorage.getItem(NOTIFIED_DAY_KEY);
  if (!shouldNotifyStepGoal(goal, steps, day, lastNotifiedDay)) return;
  if ((await getNotificationPermissionStatus()) !== "granted") return;

  await AsyncStorage.setItem(NOTIFIED_DAY_KEY, day);
  await Notifications.scheduleNotificationAsync({
    content: {
      body: `${formatSteps(steps)} Schritte heute, etwa ${formatKm(stepsKm(steps, goal.stepLengthCm))}.`,
      data: { day, module: "health" },
      title: "Schrittziel geschafft"
    },
    trigger: { channelId: dueReminderChannelId }
  });
}
