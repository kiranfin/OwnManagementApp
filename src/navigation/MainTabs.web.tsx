import { createDesktopNavigator } from "../desktop/DesktopNavigator";
import { JoinHouseholdScreen } from "../screens/household/JoinHouseholdScreen";
import { MoreScreen } from "../screens/more/MoreScreen";
import { NotificationSettingsScreen } from "../screens/more/NotificationSettingsScreen";
import { RandomizerScreen } from "../screens/more/RandomizerScreen";
import { SettingsScreen } from "../screens/more/SettingsScreen";
import { TodayScreen } from "../screens/today/TodayScreen";
import { moduleScreens } from "./moduleScreens";
import { stackScreenOptions } from "./stackOptions";

const Desktop = createDesktopNavigator();

/**
 * The navigation of the Windows app: no tabs, one history over all screens with the sidebar beside it. The route names are
 * those of the phone, so `navigate("Weather")` in a screen or widget works on both.
 */
export function MainTabs() {
  return (
    <Desktop.Navigator initialRouteName="TodayHome" screenOptions={stackScreenOptions}>
      <Desktop.Screen component={TodayScreen} name="TodayHome" />
      {moduleScreens}
      <Desktop.Screen component={MoreScreen} name="MoreHome" />
      <Desktop.Screen component={RandomizerScreen} name="Randomizer" />
      <Desktop.Screen component={SettingsScreen} name="SettingsHome" />
      <Desktop.Screen component={JoinHouseholdScreen} name="JoinHousehold" />
      <Desktop.Screen component={NotificationSettingsScreen} name="NotificationSettings" />
    </Desktop.Navigator>
  );
}
