import type { LinkingOptions } from "@react-navigation/native";
import { appScheme } from "../widgets/links";
import { shortcutMl } from "../utils/waterShortcut";
import type { TabsParamList } from "./MainTabs";

/** Reads `?create=1` (open the create form right away) from a link, the widgets use it for their "add" buttons. */
const parseCreate = (value: string) => value === "1";

/** Reads `?add=250` (millilitres to log) from a link. Anything but a sensible amount is dropped. */
const parseAdd = (value: string) => shortcutMl(value) ?? undefined;

/**
 * Deep links of the app, used by the homescreen widgets (`ownmanagement://todos`). Every module opens inside the
 * Heute tab, so back always returns to the dashboard.
 */
export const linking: LinkingOptions<TabsParamList> = {
  config: {
    screens: {
      Heute: {
        initialRouteName: "TodayHome",
        screens: {
          Birthdays: "geburtstage",
          Canteen: "kantine",
          Coc: "coc",
          Health: "health",
          Household: "haushalt",
          Lectures: "vorlesungen",
          LecturesConnect: "vorlesungen/verbinden",
          LecturesLink: "vorlesungen/faecher",
          News: "news",
          NoteEditor: "notizen/neu",
          NotesList: "notizen",
          Server: "server",
          ServerDetail: "server/:serverId",
          Brushing: "health/zaehne",
          BrushSettings: "health/zaehne/buerste",
          Sleep: "health/schlaf",
          SleepSettings: "health/schlaf/einstellungen",
          Steps: "health/schritte",
          Shopping: { parse: { create: parseCreate, market: String }, path: "einkauf" },
          TodayHome: "heute",
          Tischtennis: "tischtennis",
          TodosList: { parse: { create: parseCreate }, path: "todos" },
          Transit: "bus",
          Uni: "uni",
          UniAssign: "uni/zuordnen",
          UniSettings: "uni/einstellungen",
          Water: { parse: { add: parseAdd }, path: "health/wasser" },
          Watchlist: "watchlist",
          Weather: "wetter"
        }
      },
      Mehr: { initialRouteName: "MoreHome", screens: { Randomizer: "randomizer" } },
      Settings: { initialRouteName: "SettingsHome", screens: { JoinHousehold: "join/:code" } }
    }
  },
  prefixes: [`${appScheme}://`]
};
