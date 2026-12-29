import { DesktopSettings } from "../../components/settings/desktop/DesktopSettings";

/** Settings in the Windows app: sections beside their content. */
export function SettingsScreen({ navigation }: { navigation: { navigate(route: string): void } }) {
  return <DesktopSettings navigation={navigation} />;
}
