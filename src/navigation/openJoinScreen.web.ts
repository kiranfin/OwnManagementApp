import type { NavigationProp, ParamListBase } from "@react-navigation/native";

/** Opens the join screen of the household with an invite code. The Windows app has no tabs around it. */
export function openJoinScreen(navigation: NavigationProp<ParamListBase>, code: string) {
  navigation.navigate("JoinHousehold", { code });
}
