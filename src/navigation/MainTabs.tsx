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
import { LecturesConnectScreen } from "../screens/lectures/LecturesConnectScreen";
import { LecturesDatesScreen } from "../screens/lectures/LecturesDatesScreen";
import { LecturesLinkScreen } from "../screens/lectures/LecturesLinkScreen";
import { LecturesScreen } from "../screens/lectures/LecturesScreen";
import { TischtennisScreen } from "../screens/tischtennis/TischtennisScreen";
import { TodayScreen } from "../screens/today/TodayScreen";
import { TodosScreen } from "../screens/todos/TodosScreen";
import { WeatherLocationsScreen } from "../screens/weather/WeatherLocationsScreen";
import { WeatherScreen } from "../screens/weather/WeatherScreen";
import { NewsArticleParams, NewsStoriesParams } from "../utils/news";
import { useTokens } from "../theme/useTokens";
import { healthScreens } from "./healthScreens";
import { stackScreenOptions } from "./stackOptions";
import { HealthRoutes } from "./healthRoutes";
import { LectureRoutes } from "./lectureRoutes";
import { NoteRoutes } from "./noteRoutes";

const Tabs = createBottomTabNavigator();
type TodayStackParamList = NoteRoutes & HealthRoutes & LectureRoutes & {
  TodayHome: undefined;
  TodosList: { create?: boolean } | undefined;
  Birthdays: { create?: boolean } | undefined;
  Canteen: undefined;
  Coc: undefined;
  Household: { create?: boolean; editTaskId?: string } | undefined;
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
  Watchlist: { create?: boolean } | undefined;
  Weather: undefined;
  WeatherLocations: undefined;
};

type MoreStackParamList = NoteRoutes & HealthRoutes & LectureRoutes & {
  MoreHome: undefined;
  Randomizer: undefined;
  Server: undefined;
  ServerDetail: { serverId: string };
  Birthdays: { create?: boolean } | undefined;
  Canteen: undefined;
  Coc: undefined;
  Tischtennis: undefined;
  TodosList: { create?: boolean } | undefined;
  Household: { create?: boolean; editTaskId?: string } | undefined;
  News: undefined;
  NewsArticle: NewsArticleParams;
  NewsStories: NewsStoriesParams;
  Shopping: { create?: boolean; market?: string } | undefined;
  Watchlist: { create?: boolean } | undefined;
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

/** Stories cover the whole screen, tab bar included. The swipe down to close is done in the screen itself. */
const storyScreenOptions = { animation: "slide_from_bottom", gestureEnabled: false, headerShown: false, presentation: "fullScreenModal" } as const;

const TodayStack = createNativeStackNavigator<TodayStackParamList>();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();
const SettingsStack = createNativeStackNavigator<SettingsStackParamList>();

function TodayNavigator() {
  return (
    <TodayStack.Navigator screenOptions={stackScreenOptions}>
      <TodayStack.Screen name="TodayHome" component={TodayScreen} />
      <TodayStack.Screen name="TodosList" component={TodosScreen} />
      <TodayStack.Screen name="Birthdays" component={BirthdaysScreen} />
      <TodayStack.Screen name="Canteen" component={CanteenScreen} />
      <TodayStack.Screen name="Coc" component={CocScreen} />
      <TodayStack.Screen name="Tischtennis" component={TischtennisScreen} />
      <TodayStack.Screen name="Household" component={HouseholdScreen} />
      <TodayStack.Screen name="News" component={NewsScreen} />
      <TodayStack.Screen name="NewsArticle" component={NewsArticleScreen} />
      <TodayStack.Screen name="NewsStories" component={NewsStoriesScreen} options={storyScreenOptions} />
      <TodayStack.Screen name="Transit" component={TransitScreen} />
      <TodayStack.Screen name="Server" component={ServerScreen} />
      <TodayStack.Screen name="ServerDetail" component={ServerDetailScreen} />
      <TodayStack.Screen name="NotesList" component={NotesScreen} />
      <TodayStack.Screen name="NoteDetail" component={NoteDetailScreen} />
      <TodayStack.Screen name="NoteEditor" component={NoteEditorScreen} />
      <TodayStack.Screen name="Shopping" component={ShoppingScreen} />
      <TodayStack.Screen name="Watchlist" component={WatchlistScreen} />
      <TodayStack.Screen name="Uni" component={UniScreen} />
      <TodayStack.Screen name="UniCourse" component={UniCourseScreen} />
      <TodayStack.Screen name="UniAssign" component={UniAssignScreen} />
      <TodayStack.Screen name="UniSettings" component={UniSettingsScreen} />
      <TodayStack.Screen name="Lectures" component={LecturesScreen} />
      <TodayStack.Screen name="LecturesConnect" component={LecturesConnectScreen} />
      <TodayStack.Screen name="LecturesLink" component={LecturesLinkScreen} />
      <TodayStack.Screen name="LecturesDates" component={LecturesDatesScreen} />
      <TodayStack.Screen name="Weather" component={WeatherScreen} />
      <TodayStack.Screen name="WeatherLocations" component={WeatherLocationsScreen} />
      {healthScreens.map((screen) => (
        <TodayStack.Screen component={screen.component} key={screen.name} name={screen.name} />
      ))}
    </TodayStack.Navigator>
  );
}

function MoreNavigator() {
  return (
    <MoreStack.Navigator screenOptions={stackScreenOptions}>
      <MoreStack.Screen name="MoreHome" component={MoreScreen} />
      <MoreStack.Screen name="Randomizer" component={RandomizerScreen} />
      <MoreStack.Screen name="Server" component={ServerScreen} />
      <MoreStack.Screen name="ServerDetail" component={ServerDetailScreen} />
      <MoreStack.Screen name="Birthdays" component={BirthdaysScreen} />
      <MoreStack.Screen name="Canteen" component={CanteenScreen} />
      <MoreStack.Screen name="Coc" component={CocScreen} />
      <MoreStack.Screen name="Tischtennis" component={TischtennisScreen} />
      <MoreStack.Screen name="TodosList" component={TodosScreen} />
      <MoreStack.Screen name="Household" component={HouseholdScreen} />
      <MoreStack.Screen name="Shopping" component={ShoppingScreen} />
      <MoreStack.Screen name="NotesList" component={NotesScreen} />
      <MoreStack.Screen name="NoteDetail" component={NoteDetailScreen} />
      <MoreStack.Screen name="NoteEditor" component={NoteEditorScreen} />
      <MoreStack.Screen name="News" component={NewsScreen} />
      <MoreStack.Screen name="NewsArticle" component={NewsArticleScreen} />
      <MoreStack.Screen name="NewsStories" component={NewsStoriesScreen} options={storyScreenOptions} />
      <MoreStack.Screen name="Watchlist" component={WatchlistScreen} />
      <MoreStack.Screen name="Uni" component={UniScreen} />
      <MoreStack.Screen name="UniCourse" component={UniCourseScreen} />
      <MoreStack.Screen name="UniAssign" component={UniAssignScreen} />
      <MoreStack.Screen name="UniSettings" component={UniSettingsScreen} />
      <MoreStack.Screen name="Transit" component={TransitScreen} />
      <MoreStack.Screen name="Lectures" component={LecturesScreen} />
      <MoreStack.Screen name="LecturesConnect" component={LecturesConnectScreen} />
      <MoreStack.Screen name="LecturesLink" component={LecturesLinkScreen} />
      <MoreStack.Screen name="LecturesDates" component={LecturesDatesScreen} />
      <MoreStack.Screen name="Weather" component={WeatherScreen} />
      <MoreStack.Screen name="WeatherLocations" component={WeatherLocationsScreen} />
      {healthScreens.map((screen) => (
        <MoreStack.Screen component={screen.component} key={screen.name} name={screen.name} />
      ))}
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
