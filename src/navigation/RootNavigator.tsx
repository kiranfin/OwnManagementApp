import { NavigationContainer } from "@react-navigation/native";
import { useAuthStore } from "../store/auth.store";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabs } from "./MainTabs";

export function RootNavigator() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return <NavigationContainer>{accessToken ? <MainTabs /> : <AuthNavigator />}</NavigationContainer>;
}
