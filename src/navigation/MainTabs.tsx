import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { NavigatorScreenParams } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { TabBar } from "../components/ui/TabBar";
import { BirthdaysScreen } from "../screens/birthdays/BirthdaysScreen";
import { CanteenScreen } from "../screens/canteen/CanteenScreen";
import { CocScreen } from "../screens/coc/CocScreen";
import { HealthRemindersScreen } from "../screens/health/HealthRemindersScreen";
import { MoreScreen } from "../screens/more/MoreScreen";
import { NotificationSettingsScreen } from "../screens/more/NotificationSettingsScreen";
import { NewsArticleScreen } from "../screens/news/NewsArticleScreen";
import { NewsScreen } from "../screens/news/NewsScreen";
import { NewsStoriesScreen } from "../screens/news/NewsStoriesScreen";
import { RandomizerScreen } from "../screens/more/RandomizerScreen";
import { ServerDetailScreen } from "../screens/server/ServerDetailScreen";
import { ServerScreen } from "../screens/server/ServerScreen";
import { ShoppingScreen } from "../screens/shopping/ShoppingScreen";
import { SettingsScreen } from "../screens/more/SettingsScreen";
import { TransitScreen } from "../screens/more/TransitScreen";
import { WatchlistScreen } from "../screens/more/WatchlistScreen";
import { UniAssignScreen } from "../screens/uni/UniAssignScreen";
import { UniCourseScreen } from "../screens/uni/UniCourseScreen";
import { UniScreen } from "../screens/uni/UniScreen";
import { UniSettingsScreen } from "../screens/uni/UniSettingsScreen";
import { NoteDetailScreen } from "../screens/notes/NoteDetailScreen";
import { NoteEditorScreen } from "../screens/notes/NoteEditorScreen";
import { NotesScreen } from "../screens/notes/NotesScreen";
import { HouseholdScreen } from "../screens/household/HouseholdScreen";
import { JoinHouseholdScreen } from "../screens/household/JoinHouseholdScreen";
import { TischtennisScreen } from "../screens/tischtennis/TischtennisScreen";
import { TodayScreen } from "../screens/today/TodayScreen";
import { TodosScreen } from "../screens/todos/TodosScreen";
import { WeatherLocationsScreen } from "../screens/weather/WeatherLocationsScreen";
import { WeatherScreen } from "../screens/weather/WeatherScreen";
import { NewsArticleParams, NewsStoriesParams } from "../utils/news";
import { useTokens } from "../theme/useTokens";
import { healthScreens } from "./healthScreens";
import { HealthRoutes } from "./healthRoutes";
import { NoteRoutes } from "./noteRoutes";

const Tabs = createBottomTabNavigator();
type TodayStackParamList = NoteRoutes & HealthRoutes & {
  TodayHome: undefined;
  TodosList: { create?: boolean } | undefined;
  Birthdays: undefined;
  Canteen: undefined;
  Coc: undefined;
  Household: { editTaskId?: string } | undefined;
  News: undefined;
  NewsArticle: NewsArticleParams;
  NewsStories: NewsStoriesParams;
  Server: undefined;
  ServerDetail: { serverId: string };
  Shopping: { create?: boolean; market?: string } | undefined;
  Tischtennis: undefined;
  Transit: undefined;
  Uni: undefined;
  UniCourse: { courseId: string };
  UniAssign: undefined;
  UniSettings: undefined;
  Watchlist: undefined;
  Weather: undefined;
  WeatherLocations: undefined;
};

type MoreStackParamList = NoteRoutes & HealthRoutes & {
  MoreHome: undefined;
  Randomizer: undefined;
  Server: undefined;
  ServerDetail: { serverId: string };
  Birthdays: undefined;
  Canteen: undefined;
  Coc: undefined;
  Tischtennis: undefined;
  TodosList: { create?: boolean } | undefined;
  Household: { editTaskId?: string } | undefined;
  News: undefined;
  NewsArticle: NewsArticleParams;
  NewsStories: NewsStoriesParams;
  Shopping: { create?: boolean; market?: string } | undefined;
  Watchlist: undefined;
  Transit: undefined;
  Uni: undefined;
  UniCourse: { courseId: string };
  UniAssign: undefined;
  UniSettings: undefined;
  Weather: undefined;
  WeatherLocations: undefined;
};

export type SettingsStackParamList = {
  HealthReminders: undefined;
  JoinHousehold: { code?: string } | undefined;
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

/** Stories cover the whole screen, tab bar included. The swipe down to close is done in the screen itself. */
const storyScreenOptions = { animation: "slide_from_bottom", gestureEnabled: false, headerShown: false, presentation: "fullScreenModal" } as const;

const TodayStack = createNativeStackNavigator<TodayStackParamList>();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();
const SettingsStack = createNativeStackNavigator<SettingsStackParamList>();

function TodayNavigator() {
  return (
    <TodayStack.Navigator>
      <TodayStack.Screen name="TodayHome" component={TodayScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="TodosList" component={TodosScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Birthdays" component={BirthdaysScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Canteen" component={CanteenScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Coc" component={CocScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Tischtennis" component={TischtennisScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Household" component={HouseholdScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="News" component={NewsScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="NewsArticle" component={NewsArticleScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="NewsStories" component={NewsStoriesScreen} options={storyScreenOptions} />
      <TodayStack.Screen name="Transit" component={TransitScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Server" component={ServerScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="ServerDetail" component={ServerDetailScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="NotesList" component={NotesScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="NoteDetail" component={NoteDetailScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="NoteEditor" component={NoteEditorScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Shopping" component={ShoppingScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Watchlist" component={WatchlistScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Uni" component={UniScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="UniCourse" component={UniCourseScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="UniAssign" component={UniAssignScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="UniSettings" component={UniSettingsScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Weather" component={WeatherScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="WeatherLocations" component={WeatherLocationsScreen} options={{ headerShown: false }} />
      {healthScreens.map((screen) => (
        <TodayStack.Screen component={screen.component} key={screen.name} name={screen.name} options={{ headerShown: false }} />
      ))}
    </TodayStack.Navigator>
  );
}

function MoreNavigator() {
  return (
    <MoreStack.Navigator>
      <MoreStack.Screen name="MoreHome" component={MoreScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Randomizer" component={RandomizerScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Server" component={ServerScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="ServerDetail" component={ServerDetailScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Birthdays" component={BirthdaysScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Canteen" component={CanteenScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Coc" component={CocScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Tischtennis" component={TischtennisScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="TodosList" component={TodosScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Household" component={HouseholdScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Shopping" component={ShoppingScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NotesList" component={NotesScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NoteDetail" component={NoteDetailScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NoteEditor" component={NoteEditorScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="News" component={NewsScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NewsArticle" component={NewsArticleScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NewsStories" component={NewsStoriesScreen} options={storyScreenOptions} />
      <MoreStack.Screen name="Watchlist" component={WatchlistScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Uni" component={UniScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="UniCourse" component={UniCourseScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="UniAssign" component={UniAssignScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="UniSettings" component={UniSettingsScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Transit" component={TransitScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Weather" component={WeatherScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="WeatherLocations" component={WeatherLocationsScreen} options={{ headerShown: false }} />
      {healthScreens.map((screen) => (
        <MoreStack.Screen component={screen.component} key={screen.name} name={screen.name} options={{ headerShown: false }} />
      ))}
    </MoreStack.Navigator>
  );
}

function SettingsNavigator() {
  return (
    <SettingsStack.Navigator>
      <SettingsStack.Screen name="SettingsHome" component={SettingsScreen} options={{ headerShown: false }} />
      <SettingsStack.Screen name="JoinHousehold" component={JoinHouseholdScreen} options={{ headerShown: false }} />
      <SettingsStack.Screen name="NotificationSettings" component={NotificationSettingsScreen} options={{ headerShown: false }} />
      <SettingsStack.Screen name="HealthReminders" component={HealthRemindersScreen} options={{ headerShown: false }} />
      <SettingsStack.Screen name="UniSettings" component={UniSettingsScreen} options={{ headerShown: false }} />
      <SettingsStack.Screen name="UniAssign" component={UniAssignScreen} options={{ headerShown: false }} />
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
