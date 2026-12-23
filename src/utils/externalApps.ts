import { Linking } from "react-native";
import { showAlert } from "../store/alert.store";

export type ExternalAppId = "coc" | "study" | "tischtennis";

type ExternalApp = {
  name: string;
  /** Deep link scheme of the app. Paths work because both apps use Expo Router (`coctracker://war`). */
  url: string;
  /** Where to get the app when it is missing. Only apps shipped through the Kiranfin Store have one. */
  storeUrl?: string;
};

export const EXTERNAL_APPS: Record<ExternalAppId, ExternalApp> = {
  coc: { name: "CoC Tracker", storeUrl: "kiranfinstore://", url: "coctracker://" },
  study: { name: "KiranfinStudy", storeUrl: "kiranfinstore://", url: "kiranfinstudy://" },
  tischtennis: { name: "MyTTR Tracker", url: "tttracker://" }
};

/** Opens a store url and does nothing when the store is missing too, there is nothing left to offer then. */
function openStore(storeUrl: string) {
  Linking.openURL(storeUrl).catch(() => undefined); // Store not installed either: closing the alert is the only sensible outcome.
}

function showNotInstalled(app: ExternalApp) {
  const buttons = app.storeUrl
    ? [{ style: "cancel" as const, text: "Abbrechen" }, { onPress: () => openStore(app.storeUrl ?? ""), text: "Kiranfin Store öffnen" }]
    : [{ text: "OK" }];
  showAlert(`${app.name} ist nicht installiert`, `Installiere ${app.name}, um alle Details zu sehen.`, buttons, { tone: "info" });
}

/**
 * Opens the other app, optionally on a path (`openExternalApp("coc", "war")`). `canOpenURL` is not used on purpose: on
 * Android 11+ it needs a `<queries>` manifest entry. `openURL` rejects when no app handles the scheme.
 */
export async function openExternalApp(id: ExternalAppId, path = "") {
  const app = EXTERNAL_APPS[id];

  try {
    await Linking.openURL(`${app.url}${path}`);
  } catch {
    showNotInstalled(app);
  }
}
