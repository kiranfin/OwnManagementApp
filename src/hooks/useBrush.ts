import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { Linking } from "react-native";
import { BrushRow } from "../components/health/BrushingDayView";
import { fetchedText } from "../components/health/brushingText";
import type { FoundBrush } from "../../modules/toothbrush";
import { syncBrush } from "../health/brushImport";
import { connectFoundBrush, forgetBrush, isToothbrushSupported, requestBrushPermission, searchBrush } from "../health/toothbrush";
import { showAlert } from "../store/alert.store";
import { useAuthStore } from "../store/auth.store";
import { useBrushStore } from "../store/brush.store";
import { showToast } from "../store/toast.store";

/** The row about the toothbrush: the connected one, the way to connect one, or nothing where the phone cannot. */
export function useBrushRow(): BrushRow {
  const status = useBrushStore((state) => state.status);
  if (!isToothbrushSupported()) return null;
  if (!status) return { subtitle: "Oral-B iO mit Bluetooth", title: "Zahnbürste verbinden" };
  const battery = status.battery === null ? "" : `Akku ${status.battery} %, `;
  return { subtitle: `${battery}${fetchedText(status.lastFetchAt)}`, title: status.name };
}

/** Reads the brush now. Resolves to null without a brush, rejects when Bluetooth is off or not allowed. */
export function useBrushFetch() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  return useCallback(async () => (token && userId ? syncBrush({ queryClient, token, userId }) : null), [queryClient, token, userId]);
}

/** Shows why the brush could not be reached. The native module names the reason in `code`. */
function showBrushProblem(error: unknown) {
  console.warn("Zahnbürste nicht erreichbar", error);
  const code = (error as { code?: string }).code;
  if (code === "BLUETOOTH_OFF") showAlert("Bluetooth ist aus", "Schalte Bluetooth ein und versuche es noch einmal.", undefined, { tone: "info" });
  else if (code === "PERMISSION_MISSING") showPermissionHint();
  else if (code === "SESSIONS_REFUSED") showAlert("Putzen nicht lesbar", "Die Bürste ist verbunden, gibt ihre gespeicherten Einträge aber nicht heraus. Schließ die Oral-B App und versuche es noch einmal.", undefined, { tone: "info" });
  else showAlert("Bürste nicht erreicht", "Schalte die Bürste kurz ein und versuche es noch einmal.", undefined, { tone: "info" });
}

function showPermissionHint() {
  showAlert(
    "Zugriff fehlt",
    "Ohne die Berechtigung „Geräte in der Nähe“ kann die App die Bürste nicht finden.",
    [{ style: "cancel", text: "Abbrechen" }, { onPress: () => void Linking.openSettings(), text: "Einstellungen" }],
    { tone: "info" }
  );
}

export type BrushSearch = { phase: "idle" } | { phase: "searching" } | { phase: "notFound" } | { brush: FoundBrush; phase: "found" };

/** Searching, connecting, reading and unpairing the toothbrush on its settings page. */
export function useBrushSetup() {
  const [search, setSearch] = useState<BrushSearch>({ phase: "idle" });
  /** Counts the searches, so the answer of a cancelled one is dropped. */
  const attempt = useRef(0);
  const fetch = useBrushFetch();
  const refresh = useBrushStore((state) => state.refresh);

  const read = useCallback(async () => {
    try {
      const result = await fetch();
      if (!result) return;
      if (!result.reached) showAlert("Bürste nicht erreicht", "Schalte die Bürste kurz ein und versuche es noch einmal.", undefined, { tone: "info" });
      else showToast({ text: result.saved === 0 ? "Nichts Neues auf der Bürste." : `${result.saved} mal Putzen abgeholt.`, tone: result.saved === 0 ? "info" : "success" });
    } catch (error) {
      showBrushProblem(error);
    }
  }, [fetch]);

  const start = useCallback(async () => {
    const own = ++attempt.current;
    try {
      if (!(await requestBrushPermission())) return showPermissionHint();
      setSearch({ phase: "searching" });
      const brush = await searchBrush();
      if (own === attempt.current) setSearch(brush ? { brush, phase: "found" } : { phase: "notFound" });
    } catch (error) {
      if (own !== attempt.current) return;
      setSearch({ phase: "idle" });
      showBrushProblem(error);
    }
  }, []);

  const cancel = useCallback(() => {
    attempt.current += 1;
    setSearch({ phase: "idle" });
  }, []);

  const connect = useCallback(async () => {
    connectFoundBrush();
    setSearch({ phase: "idle" });
    refresh();
    await read();
  }, [read, refresh]);

  const unpair = useCallback(
    () =>
      showAlert("Bürste trennen?", "Deine bisherigen Einträge bleiben.", [
        { style: "cancel", text: "Abbrechen" },
        {
          onPress: () => {
            forgetBrush();
            refresh();
          },
          style: "destructive",
          text: "Trennen"
        }
      ]),
    [refresh]
  );

  return { cancel, connect, read, search, start, unpair };
}
