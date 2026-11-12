import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StyleSheet, View } from "react-native";
import { Home, LayoutGrid, LucideIcon, Settings } from "../components/ui/icons";
import { BirthdaysScreen } from "../screens/birthdays/BirthdaysScreen";
import { CanteenScreen } from "../screens/canteen/CanteenScreen";
import { MoreScreen } from "../screens/more/MoreScreen";
import { NotificationSettingsScreen } from "../screens/more/NotificationSettingsScreen";
import { NewsArticleScreen } from "../screens/news/NewsArticleScreen";
import { NewsScreen } from "../screens/news/NewsScreen";
import { NewsStoriesScreen } from "../screens/news/NewsStoriesScreen";
import { RandomizerScreen } from "../screens/more/RandomizerScreen";
import { ServerScreen } from "../screens/server/ServerScreen";
import { ShoppingScreen } from "../screens/shopping/ShoppingScreen";
import { SettingsScreen } from "../screens/more/SettingsScreen";
import { TransitScreen } from "../screens/more/TransitScreen";
import { WatchlistScreen } from "../screens/more/WatchlistScreen";
import { CreateNoteScreen } from "../screens/notes/CreateNoteScreen";
import { NoteDetailScreen } from "../screens/notes/NoteDetailScreen";
import { NotesScreen } from "../screens/notes/NotesScreen";
import { HouseholdScreen } from "../screens/household/HouseholdScreen";
import { TodayScreen } from "../screens/today/TodayScreen";
import { CreateTodoScreen } from "../screens/todos/CreateTodoScreen";
import { EditTodoScreen } from "../screens/todos/EditTodoScreen";
import { TodosScreen } from "../screens/todos/TodosScreen";
import { WeatherLocationsScreen } from "../screens/weather/WeatherLocationsScreen";
import { WeatherScreen } from "../screens/weather/WeatherScreen";
import { Note, Todo } from "../types";
import { NewsArticleParams, NewsStoriesParams } from "../utils/news";
import { useThemeColors } from "../store/theme.store";

const Tabs = createBottomTabNavigator();
type TodayStackParamList = {
  TodayHome: undefined;
  TodosList: undefined;
  Birthdays: undefined;
  Canteen: undefined;
  CreateTodo: undefined;
  EditTodo: { todo: Todo };
  Household: { editTaskId?: string } | undefined;
  News: undefined;
  NewsArticle: NewsArticleParams;
  NewsStories: NewsStoriesParams;
  Server: undefined;
  Shopping: undefined;
  Transit: undefined;
  Watchlist: undefined;
  Weather: undefined;
  WeatherLocations: undefined;
};

type MoreStackParamList = {
  MoreHome: undefined;
  Randomizer: undefined;
  Server: undefined;
  Birthdays: undefined;
  Canteen: undefined;
  TodosList: undefined;
  Household: { editTaskId?: string } | undefined;
  NotesList: undefined;
  CreateNote: undefined;
  NoteDetail: { note: Note };
  News: undefined;
  NewsArticle: NewsArticleParams;
  NewsStories: NewsStoriesParams;
  Shopping: undefined;
  Watchlist: undefined;
  Transit: undefined;
  Weather: undefined;
  WeatherLocations: undefined;
};

type SettingsStackParamList = {
  NotificationSettings: undefined;
  SettingsHome: undefined;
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
      <TodayStack.Screen name="CreateTodo" component={CreateTodoScreen} options={{ title: "Todo erstellen" }} />
      <TodayStack.Screen name="EditTodo" component={EditTodoScreen} options={{ title: "Todo bearbeiten" }} />
      <TodayStack.Screen name="Household" component={HouseholdScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="News" component={NewsScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="NewsArticle" component={NewsArticleScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="NewsStories" component={NewsStoriesScreen} options={storyScreenOptions} />
      <TodayStack.Screen name="Transit" component={TransitScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Server" component={ServerScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Shopping" component={ShoppingScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Watchlist" component={WatchlistScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Weather" component={WeatherScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="WeatherLocations" component={WeatherLocationsScreen} options={{ headerShown: false }} />
    </TodayStack.Navigator>
  );
}

function MoreNavigator() {
  return (
    <MoreStack.Navigator>
      <MoreStack.Screen name="MoreHome" component={MoreScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Randomizer" component={RandomizerScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Server" component={ServerScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Birthdays" component={BirthdaysScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Canteen" component={CanteenScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="TodosList" component={TodosScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Household" component={HouseholdScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Shopping" component={ShoppingScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NotesList" component={NotesScreen} options={{ title: "Notizen" }} />
      <MoreStack.Screen name="CreateNote" component={CreateNoteScreen} options={{ title: "Notiz erstellen" }} />
      <MoreStack.Screen name="NoteDetail" component={NoteDetailScreen} options={{ title: "Notiz" }} />
      <MoreStack.Screen name="News" component={NewsScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NewsArticle" component={NewsArticleScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NewsStories" component={NewsStoriesScreen} options={storyScreenOptions} />
      <MoreStack.Screen name="Watchlist" component={WatchlistScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Transit" component={TransitScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Weather" component={WeatherScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="WeatherLocations" component={WeatherLocationsScreen} options={{ headerShown: false }} />
    </MoreStack.Navigator>
  );
}

function SettingsNavigator() {
  return (
    <SettingsStack.Navigator>
      <SettingsStack.Screen name="SettingsHome" component={SettingsScreen} options={{ headerShown: false }} />
      <SettingsStack.Screen name="NotificationSettings" component={NotificationSettingsScreen} options={{ headerShown: false }} />
    </SettingsStack.Navigator>
  );
}

function TabIcon({ color, focused, icon: Icon }: { color: string; focused: boolean; icon: LucideIcon }) {
  const colors = useThemeColors();

  return (
    <View style={[styles.tabIcon, focused && { backgroundColor: colors.accentSoft }]}>
      <Icon color={focused ? colors.accentText : color} size={21} strokeWidth={focused ? 2.3 : 2} />
    </View>
  );
}

export function MainTabs() {
  const colors = useThemeColors();

  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 2
        },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderTopWidth: 1,
          elevation: 0,
          height: 80,
          paddingBottom: 16,
          paddingTop: 8,
          shadowOpacity: 0
        }
      }}
    >
      <Tabs.Screen
        name="Heute"
        component={TodayNavigator}
        options={{
          popToTopOnBlur: true,
          tabBarIcon: ({ color, focused }) => <TabIcon color={color} focused={focused} icon={Home} />,
          tabBarLabel: "Heute"
        }}
      />
      <Tabs.Screen
        name="Mehr"
        component={MoreNavigator}
        options={{
          popToTopOnBlur: true,
          tabBarIcon: ({ color, focused }) => <TabIcon color={color} focused={focused} icon={LayoutGrid} />,
          tabBarLabel: "Module"
        }}
      />
      <Tabs.Screen
        name="Settings"
        component={SettingsNavigator}
        options={{
          popToTopOnBlur: true,
          tabBarIcon: ({ color, focused }) => <TabIcon color={color} focused={focused} icon={Settings} />,
          tabBarLabel: "Einstellungen"
        }}
      />
    </Tabs.Navigator>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    alignItems: "center",
    borderRadius: 999,
    height: 30,
    justifyContent: "center",
    width: 56
  }
});
