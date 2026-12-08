import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { pushApi } from "../api/push.api";
import { ensureNotificationPermissions, ensureSharedChannel } from "./permissions";

/** Push messages are set up for Android only, like the rest of the push setup. */
export const pushSupported = Platform.OS === "android";

const PUSH_TOKEN_KEY = "own_management_push_token";

/**
 * Asks for the notification permission, creates the channel and gives the backend the Expo push token of this
 * device. Throws when no token can be had (for example without Firebase credentials in the build), the caller logs it.
 */
export async function registerForPush(accessToken: string) {
  if (!pushSupported || !(await ensureNotificationPermissions())) return;

  await ensureSharedChannel();
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const { data: pushToken } = await Notifications.getExpoPushTokenAsync({ projectId });

  await pushApi.registerDevice(accessToken, pushToken);
  await SecureStore.setItemAsync(PUSH_TOKEN_KEY, pushToken);
}

/** Takes this device off the account, so the next person who signs in here does not get these messages. */
export async function unregisterPush(accessToken: string) {
  const pushToken = await SecureStore.getItemAsync(PUSH_TOKEN_KEY);
  if (!pushToken) return;

  await pushApi.removeDevice(accessToken, pushToken);
  await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY);
}
