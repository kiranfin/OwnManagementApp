import { isDesktop } from "../web/desktop";

/** The Windows app reminds through its stand-in for `expo-notifications`, a plain browser does not remind. */
export const notificationsSupported = isDesktop;
