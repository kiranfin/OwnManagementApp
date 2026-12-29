import { createNavigatorFactory, DefaultNavigatorOptions, ParamListBase, StackActionHelpers, StackNavigationState, StackRouterOptions, useNavigationBuilder } from "@react-navigation/native";
import { NativeStackNavigationEventMap, NativeStackNavigationOptions, NativeStackNavigationProp, NativeStackView } from "@react-navigation/native-stack";
import { DesktopShell } from "./DesktopShell";
import { HistoryRouter } from "./history";

type Props = DefaultNavigatorOptions<
  ParamListBase,
  string | undefined,
  StackNavigationState<ParamListBase>,
  NativeStackNavigationOptions,
  NativeStackNavigationEventMap,
  NativeStackNavigationProp<ParamListBase>
> &
  StackRouterOptions;

/** The native stack with the history of the Windows app, framed by the sidebar. */
function DesktopNavigator({ children, initialRouteName, screenOptions }: Props) {
  const { describe, descriptors, navigation, NavigationContent, state } = useNavigationBuilder<
    StackNavigationState<ParamListBase>,
    StackRouterOptions,
    StackActionHelpers<ParamListBase>,
    NativeStackNavigationOptions,
    NativeStackNavigationEventMap
  >(HistoryRouter, { children, initialRouteName, screenOptions });

  return (
    <NavigationContent>
      <DesktopShell navigation={navigation} state={state}>
        <NativeStackView describe={describe} descriptors={descriptors} navigation={navigation} state={state} />
      </DesktopShell>
    </NavigationContent>
  );
}

export const createDesktopNavigator = () => createNavigatorFactory(DesktopNavigator)();
