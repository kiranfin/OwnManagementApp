import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Home, LayoutGrid, Settings } from "../components/ui/icons";
import { MoreScreen } from "../screens/more/MoreScreen";
import { NotificationSettingsScreen } from "../screens/more/NotificationSettingsScreen";
import { RandomizerScreen } from "../screens/more/RandomizerScreen";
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
import { useThemeColors } from "../store/theme.store";

const Tabs = createBottomTabNavigator();
type TodayStackParamList = {
  TodayHome: undefined;
  TodosList: undefined;
  CreateTodo: undefined;
  EditTodo: { todo: Todo };
  Household: { editTaskId?: string } | undefined;
  Transit: undefined;
  Weather: undefined;
  WeatherLocations: undefined;
};

type MoreStackParamList = {
  MoreHome: undefined;
  Randomizer: undefined;
  TodosList: undefined;
  Household: { editTaskId?: string } | undefined;
  NotesList: undefined;
  CreateNote: undefined;
  NoteDetail: { note: Note };
  Watchlist: undefined;
  Transit: undefined;
  Weather: undefined;
  WeatherLocations: undefined;
};

type SettingsStackParamList = {
  NotificationSettings: undefined;
  SettingsHome: undefined;
};

const TodayStack = createNativeStackNavigator<TodayStackParamList>();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();
const SettingsStack = createNativeStackNavigator<SettingsStackParamList>();

function TodayNavigator() {
  return (
    <TodayStack.Navigator>
      <TodayStack.Screen name="TodayHome" component={TodayScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="TodosList" component={TodosScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="CreateTodo" component={CreateTodoScreen} options={{ title: "Todo erstellen" }} />
      <TodayStack.Screen name="EditTodo" component={EditTodoScreen} options={{ title: "Todo bearbeiten" }} />
      <TodayStack.Screen name="Household" component={HouseholdScreen} options={{ headerShown: false }} />
      <TodayStack.Screen name="Transit" component={TransitScreen} options={{ headerShown: false }} />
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
      <MoreStack.Screen name="TodosList" component={TodosScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Household" component={HouseholdScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="NotesList" component={NotesScreen} options={{ title: "Notes" }} />
      <MoreStack.Screen name="CreateNote" component={CreateNoteScreen} options={{ title: "Note erstellen" }} />
      <MoreStack.Screen name="NoteDetail" component={NoteDetailScreen} options={{ title: "Note" }} />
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

export function MainTabs() {
  const colors = useThemeColors();

  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "800",
          marginTop: 2
        },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderTopWidth: 1,
          elevation: 0,
          height: 76,
          paddingBottom: 16,
          paddingTop: 4,
          shadowColor: "#0F172A",
          shadowOffset: { height: -8, width: 0 },
          shadowOpacity: 0.05,
          shadowRadius: 20
        }
      }}
    >
      <Tabs.Screen
        name="Heute"
        component={TodayNavigator}
        options={{ popToTopOnBlur: true, tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="Mehr"
        component={MoreNavigator}
        options={{ popToTopOnBlur: true, tabBarIcon: ({ color, size }) => <LayoutGrid color={color} size={size} /> }}
      />
      <Tabs.Screen name="Settings" component={SettingsNavigator} options={{ popToTopOnBlur: true, tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
    </Tabs.Navigator>
  );
}
