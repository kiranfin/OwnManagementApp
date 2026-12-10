/** Base URL of the CoC Tracker backend (Fastify behind Caddy). */
export const COC_API_URL = "https://kiranfin.duckdns.org/coc";

/** Base URL of the MyTTR Tracker backend. */
export const TT_API_URL = "https://kiranfin.duckdns.org/tttracker";

/**
 * Key of the CoC backend (`X-App-Key`), set as build variable like in the CoC app. Empty when the build has none,
 * the CoC screen then shows an error instead of sending a request. Never log it.
 */
export const COC_APP_KEY = process.env.EXPO_PUBLIC_COC_APP_KEY ?? "";
