import type { NavigationProp, ParamListBase } from "@react-navigation/native";

/** Opens the join screen of the household with an invite code. */
export function openJoinScreen(navigation: NavigationProp<ParamListBase>, code: string) {
  navigation.navigate("Settings", { params: { code }, screen: "JoinHousehold" });
}
