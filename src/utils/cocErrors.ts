import { ApiError } from "../api/client";
import { COC_MISSING_KEY_CODE } from "../api/coc.api";

const MESSAGES: Record<string, string> = {
  invalidTag: "Der Tag ist ungültig.",
  maintenance: "Clash of Clans ist gerade in Wartung.",
  notFound: "Dazu gibt es keinen Eintrag in Clash of Clans.",
  privateWarLog: "Kriegslog ist privat",
  rateLimited: "Zu viele Anfragen. Versuch es gleich nochmal.",
  unauthorized: "Der CoC Zugang wurde abgelehnt.",
  upstream: "Clash of Clans antwortet gerade nicht."
};

/** German text for a failed CoC call. Falls back to the message of the error. */
export function cocErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code) {
    if (error.code === COC_MISSING_KEY_CODE) return error.message;
    return MESSAGES[error.code] ?? error.message;
  }
  return error instanceof Error ? error.message : "Fehler";
}
