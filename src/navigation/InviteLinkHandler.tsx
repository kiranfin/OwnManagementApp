import { NavigationProp, useNavigation } from "@react-navigation/native";
import { useEffect, useRef, useState } from "react";
import { Linking } from "react-native";
import { useAuthStore } from "../store/auth.store";
import { parseInviteCode } from "../utils/invite";
import type { TabsParamList } from "./MainTabs";

/**
 * Keeps an invite link that arrives while nobody is signed in. The navigator cannot open it (the login screens
 * have no such route), so the code waits here and the join screen opens right after the login.
 * Signed in, the `linking` config of the navigator opens the link itself.
 */
export function InviteLinkHandler() {
  const navigation = useNavigation<NavigationProp<TabsParamList>>();
  const signedIn = Boolean(useAuthStore((state) => state.accessToken));
  const signedInNow = useRef(signedIn);
  signedInNow.current = signedIn;
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    const keep = (url: string | null) => {
      const found = parseInviteCode(url);
      if (found && !signedInNow.current) setCode(found);
    };

    Linking.getInitialURL().then(keep, () => undefined /* the initial link could not be read: the user can still type the code by hand */);
    const subscription = Linking.addEventListener("url", ({ url }) => keep(url));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!signedIn || !code) return;
    setCode(null);
    navigation.navigate("Settings", { params: { code }, screen: "JoinHousehold" });
  }, [code, navigation, signedIn]);

  return null;
}
