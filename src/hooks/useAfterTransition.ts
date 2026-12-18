import { NavigationContext, NavigationRouteContext, ParamListBase } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useContext, useEffect, useState } from "react";
import { InteractionManager } from "react-native";
import { duration } from "../theme/motion";
import { useReducedMotion } from "./useReducedMotion";

/** Safety net when the stack never reports the end of the slide (e.g. a screen that was opened without one). */
const FALLBACK_MS = duration.page + 150;

/**
 * False while the screen is still sliding in, then true for good. Heavy parts (charts, long lists, many widgets) mount only
 * when it is true, so the first commit is light and the slide starts on time. Screens that are not pushed (the first screen of
 * a stack, tests) become ready once the first interactions are done. With "Bewegung reduzieren" there is no slide, so it is true at once.
 * Reserve the same height with a placeholder until then, so nothing jumps.
 */
export function useAfterTransition() {
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<ParamListBase> | undefined;
  const route = useContext(NavigationRouteContext);
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const pushed = Boolean(navigation && route && navigation.getState().routes[0]?.key !== route.key);

  useEffect(() => {
    if (ready) return undefined;
    if (reducedMotion) {
      setReady(true);
      return undefined;
    }
    if (!pushed || !navigation) {
      const task = InteractionManager.runAfterInteractions(() => setReady(true));
      return () => task.cancel();
    }

    const removeListener = navigation.addListener("transitionEnd", () => setReady(true));
    const timer = setTimeout(() => setReady(true), FALLBACK_MS);

    return () => {
      removeListener();
      clearTimeout(timer);
    };
  }, [navigation, pushed, ready, reducedMotion]);

  return ready;
}
