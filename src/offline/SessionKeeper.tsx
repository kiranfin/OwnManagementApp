import { useEffect } from "react";
import { AppState } from "react-native";
import { refreshSessionIfExpiring } from "../store/auth.store";

/** Back in front, an access token that ends within this is replaced first, so the refetches that follow start with a valid one. */
const RESUME_REFRESH_MS = 120_000;

/**
 * Renews the access token when the app comes back to the front. After a long pause the token has ended, and without
 * this every query the focus refetches would send it, get a 401 and retry. Renders nothing.
 */
export function SessionKeeper() {
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshSessionIfExpiring(RESUME_REFRESH_MS);
    });
    return () => subscription.remove();
  }, []);

  return null;
}
