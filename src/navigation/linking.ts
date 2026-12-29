import type { LinkingOptions } from "@react-navigation/native";
import { appScheme } from "../widgets/links";
import { modulePaths } from "./linkingPaths";
import type { TabsParamList } from "./MainTabs";

/**
 * Deep links of the app, used by the homescreen widgets (`ownmanagement://todos`). Every module opens inside the
 * Heute tab, so back always returns to the dashboard.
 */
export const linking: LinkingOptions<TabsParamList> = {
  config: {
    screens: {
      Heute: { initialRouteName: "TodayHome", screens: modulePaths },
      Mehr: { initialRouteName: "MoreHome", screens: { Randomizer: "randomizer" } },
      Settings: { initialRouteName: "SettingsHome", screens: { JoinHousehold: "join/:code" } }
    }
  },
  prefixes: [`${appScheme}://`]
};
