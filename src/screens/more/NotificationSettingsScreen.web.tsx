import { DesktopSettings } from "../../components/settings/desktop/DesktopSettings";

/** A link to the reminders opens the settings of the window with that section. */
export function NotificationSettingsScreen({ navigation }: { navigation: { navigate(route: string): void } }) {
  return <DesktopSettings initialSection="Benachrichtigungen" navigation={navigation} />;
}
