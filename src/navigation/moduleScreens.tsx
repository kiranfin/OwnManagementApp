import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { BirthdaysScreen } from "../screens/birthdays/BirthdaysScreen";
import { CanteenScreen } from "../screens/canteen/CanteenScreen";
import { CocScreen } from "../screens/coc/CocScreen";
import { HouseholdScreen } from "../screens/household/HouseholdScreen";
import { LecturesConnectScreen } from "../screens/lectures/LecturesConnectScreen";
import { LecturesDatesScreen } from "../screens/lectures/LecturesDatesScreen";
import { LecturesLinkScreen } from "../screens/lectures/LecturesLinkScreen";
import { LecturesScreen } from "../screens/lectures/LecturesScreen";
import { TransitScreen } from "../screens/more/TransitScreen";
import { WatchlistScreen } from "../screens/more/WatchlistScreen";
import { NewsArticleScreen } from "../screens/news/NewsArticleScreen";
import { NewsScreen } from "../screens/news/NewsScreen";
import { NewsStoriesScreen } from "../screens/news/NewsStoriesScreen";
import { NoteDetailScreen } from "../screens/notes/NoteDetailScreen";
import { NoteEditorScreen } from "../screens/notes/NoteEditorScreen";
import { NotesScreen } from "../screens/notes/NotesScreen";
import { ServerDetailScreen } from "../screens/server/ServerDetailScreen";
import { ServerScreen } from "../screens/server/ServerScreen";
import { ShoppingScreen } from "../screens/shopping/ShoppingScreen";
import { TischtennisScreen } from "../screens/tischtennis/TischtennisScreen";
import { TodosScreen } from "../screens/todos/TodosScreen";
import type { TodosRouteParams } from "../screens/todos/useTodosScreen";
import { UniAssignScreen } from "../screens/uni/UniAssignScreen";
import { UniCourseScreen } from "../screens/uni/UniCourseScreen";
import { UniScreen } from "../screens/uni/UniScreen";
import { UniSettingsScreen } from "../screens/uni/UniSettingsScreen";
import { WeatherLocationsScreen } from "../screens/weather/WeatherLocationsScreen";
import { WeatherScreen } from "../screens/weather/WeatherScreen";
import { NewsArticleParams, NewsStoriesParams } from "../utils/news";
import { HealthRoutes } from "./healthRoutes";
import { healthScreens } from "./healthScreens";
import { LectureRoutes } from "./lectureRoutes";
import { NoteRoutes } from "./noteRoutes";

/** The screens of the modules and their params. */
export type ModuleRoutes = NoteRoutes &
  HealthRoutes &
  LectureRoutes & {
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
    TodosList: TodosRouteParams | undefined;
    Transit: undefined;
    Uni: undefined;
    UniAssign: undefined;
    UniCourse: { courseId: string };
    UniSettings: undefined;
    Watchlist: { create?: boolean } | undefined;
    Weather: undefined;
    WeatherLocations: undefined;
  };

/** Stories cover the whole screen, tab bar included. The swipe down to close is done in the screen itself. */
const storyScreenOptions = { animation: "slide_from_bottom", gestureEnabled: false, headerShown: false, presentation: "fullScreenModal" } as const;

// `Screen` is the same for every navigator, so one list of screens serves all of them.
const { Screen } = createNativeStackNavigator<ModuleRoutes>();

/** Registered by the Heute and the Module stack of the phone and by the one history of the Windows app. */
export const moduleScreens = (
  <>
    <Screen component={TodosScreen} name="TodosList" />
    <Screen component={BirthdaysScreen} name="Birthdays" />
    <Screen component={CanteenScreen} name="Canteen" />
    <Screen component={CocScreen} name="Coc" />
    <Screen component={TischtennisScreen} name="Tischtennis" />
    <Screen component={HouseholdScreen} name="Household" />
    <Screen component={NewsScreen} name="News" />
    <Screen component={NewsArticleScreen} name="NewsArticle" />
    <Screen component={NewsStoriesScreen} name="NewsStories" options={storyScreenOptions} />
    <Screen component={TransitScreen} name="Transit" />
    <Screen component={ServerScreen} name="Server" />
    <Screen component={ServerDetailScreen} name="ServerDetail" />
    <Screen component={NotesScreen} name="NotesList" />
    <Screen component={NoteDetailScreen} name="NoteDetail" />
    <Screen component={NoteEditorScreen} name="NoteEditor" />
    <Screen component={ShoppingScreen} name="Shopping" />
    <Screen component={WatchlistScreen} name="Watchlist" />
    <Screen component={UniScreen} name="Uni" />
    <Screen component={UniCourseScreen} name="UniCourse" />
    <Screen component={UniAssignScreen} name="UniAssign" />
    <Screen component={UniSettingsScreen} name="UniSettings" />
    <Screen component={LecturesScreen} name="Lectures" />
    <Screen component={LecturesConnectScreen} name="LecturesConnect" />
    <Screen component={LecturesLinkScreen} name="LecturesLink" />
    <Screen component={LecturesDatesScreen} name="LecturesDates" />
    <Screen component={WeatherScreen} name="Weather" />
    <Screen component={WeatherLocationsScreen} name="WeatherLocations" />
    {healthScreens.map((screen) => (
      <Screen component={screen.component} key={screen.name} name={screen.name} />
    ))}
  </>
);
