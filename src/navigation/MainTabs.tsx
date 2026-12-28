import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { NavigatorScreenParams } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { TabBar } from "../components/ui/TabBar";
import { HealthRemindersScreen } from "../screens/health/HealthRemindersScreen";
import { MoreScreen } from "../screens/more/MoreScreen";
import { NotificationSettingsScreen } from "../screens/more/NotificationSettingsScreen";
import { RandomizerScreen } from "../screens/more/RandomizerScreen";
import { SettingsScreen } from "../screens/more/SettingsScreen";
import { UniAssignScreen } from "../screens/uni/UniAssignScreen";
import { UniSettingsScreen } from "../screens/uni/UniSettingsScreen";
import { JoinHouseholdScreen } from "../screens/household/JoinHouseholdScreen";
import { LecturesConnectScreen } from "../screens/lectures/LecturesConnectScreen";
import { LecturesDatesScreen } from "../screens/lectures/LecturesDatesScreen";
import { LecturesLinkScreen } from "../screens/lectures/LecturesLinkScreen";
import { TodayScreen } from "../screens/today/TodayScreen";
import { useTokens } from "../theme/useTokens";
import { ModuleRoutes, moduleScreens } from "./moduleScreens";
import { stackScreenOptions } from "./stackOptions";

const Tabs = createBottomTabNavigator();
type TodayStackParamList = ModuleRoutes & { TodayHome: undefined };

type MoreStackParamList = ModuleRoutes & { MoreHome: undefined; Randomizer: undefined };

export type SettingsStackParamList = {
  HealthReminders: undefined;
  JoinHousehold: { code?: string } | undefined;
  LecturesConnect: undefined;
  LecturesDates: { subjectId: string };
  LecturesLink: undefined;
  NotificationSettings: undefined;
  SettingsHome: undefined;
  UniAssign: undefined;
  UniSettings: undefined;
};

/** The tabs and the screens of the stacks inside them, used by the deep link config. */
export type TabsParamList = {
  Heute: NavigatorScreenParams<TodayStackParamList>;
  Mehr: NavigatorScreenParams<MoreStackParamList>;
  Settings: NavigatorScreenParams<SettingsStackParamList>;
};

const TodayStack = createNativeStackNavigator<TodayStackParamList>();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();
const SettingsStack = createNativeStackNavigator<SettingsStackParamList>();

function TodayNavigator() {
  return (
    <TodayStack.Navigator screenOptions={stackScreenOptions}>
      <TodayStack.Screen name="TodayHome" component={TodayScreen} />
      {moduleScreens}
    </TodayStack.Navigator>
  );
}

function MoreNavigator() {
  return (
    <MoreStack.Navigator screenOptions={stackScreenOptions}>
      <MoreStack.Screen name="MoreHome" component={MoreScreen} />
      <MoreStack.Screen name="Randomizer" component={RandomizerScreen} />
      {moduleScreens}
    </MoreStack.Navigator>
  );
}

function SettingsNavigator() {
  return (
    <SettingsStack.Navigator screenOptions={stackScreenOptions}>
      <SettingsStack.Screen name="SettingsHome" component={SettingsScreen} />
      <SettingsStack.Screen name="JoinHousehold" component={JoinHouseholdScreen} />
      <SettingsStack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
      <SettingsStack.Screen name="HealthReminders" component={HealthRemindersScreen} />
      <SettingsStack.Screen name="UniSettings" component={UniSettingsScreen} />
      <SettingsStack.Screen name="UniAssign" component={UniAssignScreen} />
      <SettingsStack.Screen name="LecturesConnect" component={LecturesConnectScreen} />
      <SettingsStack.Screen name="LecturesLink" component={LecturesLinkScreen} />
      <SettingsStack.Screen name="LecturesDates" component={LecturesDatesScreen} />
    </SettingsStack.Navigator>
  );
}

export function MainTabs() {
  const tokens = useTokens();

  return (
    <Tabs.Navigator screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: tokens.paper } }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="Heute" component={TodayNavigator} options={{ popToTopOnBlur: true, tabBarLabel: "Heute" }} />
      <Tabs.Screen name="Mehr" component={MoreNavigator} options={{ popToTopOnBlur: true, tabBarLabel: "Module" }} />
      <Tabs.Screen name="Settings" component={SettingsNavigator} options={{ popToTopOnBlur: true, tabBarLabel: "Einstellungen" }} />
    </Tabs.Navigator>
  );
}
