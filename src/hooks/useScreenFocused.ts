import { NavigationContext } from "@react-navigation/native";
import { useContext, useEffect, useState } from "react";

/**
 * True while the screen this component lives in is the visible one. Unlike `useIsFocused` it also works outside a navigator
 * (the loader at app start), where the answer is always true. Looping animations stop while it is false.
 */
export function useScreenFocused() {
  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => navigation?.isFocused() ?? true);

  useEffect(() => {
    if (!navigation) return undefined;
    setFocused(navigation.isFocused());
    const removeFocus = navigation.addListener("focus", () => setFocused(true));
    const removeBlur = navigation.addListener("blur", () => setFocused(false));

    return () => {
      removeFocus();
      removeBlur();
    };
  }, [navigation]);

  return focused;
}
