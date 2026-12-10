import { useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { useEffect, useRef } from "react";
import { Linking } from "react-native";
import { useHousehold } from "../hooks/useHousehold";
import { useAuthStore } from "../store/auth.store";
import { appLink } from "../widgets/links";
import { pushLinkPath, pushQueryRoots } from "./pushMessage";
import { pushSupported, registerForPush } from "./pushRegistration";

/**
 * Push messages of the shared household: registers the device while the user is in a household, refetches the
 * affected screens when a message arrives in the open app, and opens Einkauf or Haushalt when one is tapped.
 */
export function PushSync() {
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const inHousehold = Boolean(useHousehold().household);
  const opened = useRef<string | null>(null);
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!pushSupported || !token || !userId || !inHousehold) return;

    registerForPush(token).catch((error) => {
      console.warn("Push konnte nicht eingerichtet werden", error);
    });
  }, [inHousehold, token, userId]);

  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      pushQueryRoots(notification.request.content.data).forEach((root) => queryClient.invalidateQueries({ queryKey: [root] }));
    });

    return () => subscription.remove();
  }, [queryClient]);

  useEffect(() => {
    // Only a tap on the notification itself opens the screen, a button (Erledigt, Später) does its work and stays out.
    const tapped = response?.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER;
    const path = response && token && tapped ? pushLinkPath(response.notification.request.content.data) : null;
    const id = response?.notification.request.identifier;
    if (!path || !id || opened.current === id) return;

    opened.current = id;
    Linking.openURL(appLink(path)).catch((error) => {
      console.warn("Benachrichtigung konnte nicht geöffnet werden", error);
    });
  }, [response, token]);

  return null;
}
