import { Platform } from "react-native";

/** `expo-notifications` throws on web as soon as reminders are read or planned, so nothing of it is mounted there. */
export const notificationsSupported = Platform.OS !== "web";
