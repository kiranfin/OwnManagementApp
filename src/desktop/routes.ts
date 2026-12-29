import { Module, moduleGroups, modules } from "../components/more/modules";

export const HOME_ROUTE = "TodayHome";
export const SETTINGS_ROUTE = "SettingsHome";
/** The page with all module tiles. The sidebar replaces it, it stays for showing and hiding modules. */
export const MODULES_ROUTE = "MoreHome";

/** The screens below the start screen of each entry of the sidebar, so the entry stays marked on them. */
const SUB_ROUTES: Record<string, string[]> = {
  [SETTINGS_ROUTE]: ["JoinHousehold", "NotificationSettings"],
  Health: [
    "BrushSettings",
    "Brushing",
    "Combo",
    "CustomFood",
    "FoodScan",
    "FoodSearch",
    "HealthReminders",
    "NutritionGoals",
    "NutritionHistory",
    "Sleep",
    "SleepSettings",
    "Steps",
    "Water",
    "Weight"
  ],
  Lectures: ["LecturesConnect", "LecturesDates", "LecturesLink"],
  News: ["NewsArticle", "NewsStories"],
  NotesList: ["NoteDetail", "NoteEditor"],
  Server: ["ServerDetail"],
  Uni: ["UniAssign", "UniCourse", "UniSettings"],
  Weather: ["WeatherLocations"]
};

/** Start screens the sidebar leads to: Heute, the settings, the module page and every module. */
const ROOT_ROUTES = new Set([HOME_ROUTE, SETTINGS_ROUTE, MODULES_ROUTE, ...modules.flatMap((module) => (module.route ? [module.route] : []))]);

/** The modules that have a page and are not hidden, in the order of the sidebar. */
export function sidebarModules(hidden: string[]): (Module & { route: string })[] {
  return moduleGroups
    .flatMap((group) => group.ids)
    .filter((id) => !hidden.includes(id))
    .flatMap((id) => modules.filter((module): module is Module & { route: string } => module.id === id && Boolean(module.route)));
}

/** The start screens in that order, Heute first. Strg 1 to 4 follow it. */
export const sidebarRoutes = (hidden: string[]) => [HOME_ROUTE, ...sidebarModules(hidden).map((module) => module.route)];

export const isRootRoute = (name: string) => ROOT_ROUTES.has(name);

/** The sidebar entry a screen belongs to, by the name of its start screen. */
export function sectionOfRoute(name: string): string {
  if (ROOT_ROUTES.has(name)) return name;
  return Object.keys(SUB_ROUTES).find((root) => SUB_ROUTES[root].includes(name)) ?? HOME_ROUTE;
}
