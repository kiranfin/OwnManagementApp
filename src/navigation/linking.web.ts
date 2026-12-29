import type { LinkingOptions, ParamListBase } from "@react-navigation/native";
import { appScheme } from "../widgets/links";
import { modulePaths } from "./linkingPaths";

/** The address of each screen of the Windows app, whose history has no tabs. A reload comes back to the same page. */
export const linking: LinkingOptions<ParamListBase> = {
  config: {
    initialRouteName: "TodayHome",
    screens: {
      ...modulePaths,
      JoinHousehold: "join/:code",
      MoreHome: "module",
      NotificationSettings: "einstellungen/benachrichtigungen",
      Randomizer: "randomizer",
      SettingsHome: "einstellungen"
    }
  },
  prefixes: [`${appScheme}://`]
};
