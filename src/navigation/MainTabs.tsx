import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { CalendarDays, CheckSquare, Home, MoreHorizontal, ShoppingCart } from "lucide-react-native";
import { colors } from "../theme/colors";
import { HouseholdScreen } from "../screens/household/HouseholdScreen";
import { MoreScreen } from "../screens/more/MoreScreen";
import { SettingsScreen } from "../screens/more/SettingsScreen";
import { CreateNoteScreen } from "../screens/notes/CreateNoteScreen";
import { NoteDetailScreen } from "../screens/notes/NoteDetailScreen";
import { NotesScreen } from "../screens/notes/NotesScreen";
import { ShoppingListDetailScreen } from "../screens/shopping/ShoppingListDetailScreen";
import { ShoppingListsScreen } from "../screens/shopping/ShoppingListsScreen";
import { TodayScreen } from "../screens/today/TodayScreen";
import { CreateTodoScreen } from "../screens/todos/CreateTodoScreen";
import { EditTodoScreen } from "../screens/todos/EditTodoScreen";
import { TodosScreen } from "../screens/todos/TodosScreen";
import { Note, ShoppingList, Todo } from "../types";

const Tabs = createBottomTabNavigator();
type TodoStackParamList = {
  TodosList: undefined;
  CreateTodo: undefined;
  EditTodo: { todo: Todo };
};

type ShoppingStackParamList = {
  ShoppingLists: undefined;
  ShoppingListDetail: { list: ShoppingList };
};

type MoreStackParamList = {
  MoreHome: undefined;
  NotesList: undefined;
  CreateNote: undefined;
  NoteDetail: { note: Note };
  Settings: undefined;
};

const TodoStack = createNativeStackNavigator<TodoStackParamList>();
const ShoppingStack = createNativeStackNavigator<ShoppingStackParamList>();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();

function TodosNavigator() {
  return (
    <TodoStack.Navigator>
      <TodoStack.Screen name="TodosList" component={TodosScreen} options={{ title: "Todos" }} />
      <TodoStack.Screen name="CreateTodo" component={CreateTodoScreen} options={{ title: "Todo erstellen" }} />
      <TodoStack.Screen name="EditTodo" component={EditTodoScreen} options={{ title: "Todo bearbeiten" }} />
    </TodoStack.Navigator>
  );
}

function ShoppingNavigator() {
  return (
    <ShoppingStack.Navigator>
      <ShoppingStack.Screen name="ShoppingLists" component={ShoppingListsScreen} options={{ title: "Listen" }} />
      <ShoppingStack.Screen name="ShoppingListDetail" component={ShoppingListDetailScreen} options={{ title: "Liste" }} />
    </ShoppingStack.Navigator>
  );
}

function MoreNavigator() {
  return (
    <MoreStack.Navigator>
      <MoreStack.Screen name="MoreHome" component={MoreScreen} options={{ title: "Mehr" }} />
      <MoreStack.Screen name="NotesList" component={NotesScreen} options={{ title: "Notes" }} />
      <MoreStack.Screen name="CreateNote" component={CreateNoteScreen} options={{ title: "Note erstellen" }} />
      <MoreStack.Screen name="NoteDetail" component={NoteDetailScreen} options={{ title: "Note" }} />
      <MoreStack.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
    </MoreStack.Navigator>
  );
}

export function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted
      }}
    >
      <Tabs.Screen name="Heute" component={TodayScreen} options={{ tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }} />
      <Tabs.Screen name="Todos" component={TodosNavigator} options={{ tabBarIcon: ({ color, size }) => <CheckSquare color={color} size={size} /> }} />
      <Tabs.Screen name="Haushalt" component={HouseholdScreen} options={{ tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} /> }} />
      <Tabs.Screen name="Listen" component={ShoppingNavigator} options={{ tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size} /> }} />
      <Tabs.Screen name="Mehr" component={MoreNavigator} options={{ tabBarIcon: ({ color, size }) => <MoreHorizontal color={color} size={size} /> }} />
    </Tabs.Navigator>
  );
}
