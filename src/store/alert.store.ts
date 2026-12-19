import { create } from "zustand";

/** What a button looks like and does: `cancel` is the quiet one, `destructive` the red one, `default` the main action. */
export type AlertButtonStyle = "cancel" | "default" | "destructive";

export type AlertButton = {
  onPress?: () => void;
  style?: AlertButtonStyle;
  text: string;
};

/**
 * What the dialog says, shown by the icon on top: `error` (something failed), `warning` (a question with a consequence, e.g. a delete),
 * `info` (neutral news, a missing permission) and `success` (something worked).
 */
export type AlertTone = "error" | "info" | "success" | "warning";

export type AlertOptions = {
  /** Without it the tone follows the buttons: a red button asks a `warning` question, several buttons are `info`, a lone OK is an `error`. */
  tone?: AlertTone;
};

/** One dialog waiting for or showing its turn. */
export type AlertRequest = {
  buttons: AlertButton[];
  id: number;
  message?: string;
  title: string;
  tone: AlertTone;
};

const OK_BUTTON: AlertButton = { text: "OK" };

type AlertState = {
  /** Removes the dialog on screen, the next one in line takes its place. */
  close: () => void;
  queue: AlertRequest[];
  show: (request: Omit<AlertRequest, "id">) => void;
};

let nextId = 1;

/** The dialogs of the app, one after another. Shown by `AlertHost`, never by a screen on its own. */
export const useAlertStore = create<AlertState>((set, get) => ({
  close: () => set({ queue: get().queue.slice(1) }),
  queue: [],
  show: (request) => {
    // The same failure twice in a row (a retried request, a double tap) would stack identical dialogs.
    const duplicate = get().queue.some((queued) => queued.title === request.title && queued.message === request.message);
    if (duplicate) return;
    set({ queue: [...get().queue, { ...request, id: nextId++ }] });
  }
}));

function resolveTone(buttons: AlertButton[]): AlertTone {
  if (buttons.some((button) => button.style === "destructive")) return "warning";
  return buttons.length > 1 ? "info" : "error";
}

/**
 * Shows a dialog card, the replacement for the system `Alert.alert` (same arguments). Without buttons it has one "OK".
 * Pressing a button closes the dialog first and then runs its `onPress`, so a button may open the next dialog.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
  const actual = buttons?.length ? buttons : [OK_BUTTON];
  useAlertStore.getState().show({ buttons: actual, message, title, tone: options?.tone ?? resolveTone(actual) });
}
