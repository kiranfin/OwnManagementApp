import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ServerSetupScreen } from "../screens/auth/ServerSetupScreen";

const Stack = createNativeStackNavigator();

/** The only page while the app has no server, or while its address is changed. */
export function ServerSetupNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ServerSetup" component={ServerSetupScreen} />
    </Stack.Navigator>
  );
}
