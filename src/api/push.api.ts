import { apiRequest } from "./client";

export const pushApi = {
  /** Saves the Expo push token of this device for the signed in user (moves it from a previous account). */
  registerDevice: (token: string, pushToken: string) =>
    apiRequest<{ success: true }>("/push/devices", { body: { platform: "android", token: pushToken }, method: "PUT", token }),
  removeDevice: (token: string, pushToken: string) =>
    apiRequest<{ success: true }>(`/push/devices/${encodeURIComponent(pushToken)}`, { method: "DELETE", token })
};
