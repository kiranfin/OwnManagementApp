import Constants from "expo-constants";

const configuredScheme = Constants.expoConfig?.scheme;

/** URL scheme of this build: `ownmanagement`, or `ownmanagement-dev` in the development variant (see app.config.js). */
export const appScheme = (Array.isArray(configuredScheme) ? configuredScheme[0] : configuredScheme) ?? "ownmanagement";

/** Deep link into the app, e.g. `ownmanagement://todos`. The navigator resolves it through its `linking` config. */
export function appLink(path: string) {
  return `${appScheme}://${path}`;
}
