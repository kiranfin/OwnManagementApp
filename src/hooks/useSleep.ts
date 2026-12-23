import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { nutritionApi } from "../api/nutrition.api";
import { requestSleepPermission } from "../health/healthConnect";
import { pickSleepSessions } from "../health/sleepFile";
import { importSleepFile, importSleepHistory } from "../health/sleepHistory";
import { hasUsageAccess, isUsageEventsAvailable, openUsageAccessSettings } from "../health/usageEvents";
import { removeNight, saveNight } from "../health/sleepSave";
import { syncSleep } from "../health/sleepSync";
import { createTempId } from "../offline/tempId";
import { showAlert } from "../store/alert.store";
import { useAuthStore } from "../store/auth.store";
import { useSleepStore } from "../store/sleep.store";
import { showToast } from "../store/toast.store";
import { SleepNight, SleepNightInput } from "../types";
import { userErrorMessage } from "../utils/errors";
import { correctedNight, ignoredNight, learnLatency, manualNight } from "../utils/sleep";
import { sleepKey } from "../utils/sleepCache";
import { useNutritionProfile, useUpdateNutritionProfile } from "./useNutritionProfile";

const DEFAULT_GOAL_MIN = 480;
const MS_PER_MIN = 60_000;

/** Nights of a range of wake days from the backend, oldest first. */
export function useSleepNights(from: string, to: string, enabled = true) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: enabled && Boolean(token && userId),
    // A new range keeps the last one on screen until it arrived, instead of flashing a skeleton.
    placeholderData: keepPreviousData,
    queryFn: () => nutritionApi.sleep(token ?? "", from, to),
    queryKey: sleepKey(userId, from, to)
  });
}

/** Goal, latency and source of the sleep page, with the defaults while the profile loads. */
export function useSleepSettings() {
  const profile = useNutritionProfile().data?.profile;
  return { goalMin: profile?.sleepGoalMin ?? DEFAULT_GOAL_MIN, latencyMin: profile?.sleepLatencyMin ?? 0, source: profile?.sleepSource ?? "AUTO" };
}

/**
 * State of the special access "Nutzungsdatenzugriff". The user grants it in the Android settings, so it is checked again
 * whenever the app comes back to the front.
 */
export function useUsageAccess() {
  const available = isUsageEventsAvailable();
  const [granted, setGranted] = useState(() => hasUsageAccess());

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => state === "active" && setGranted(hasUsageAccess()));
    return () => subscription.remove();
  }, []);

  return { available, granted, openSettings: openUsageAccessSettings };
}

/** Runs the sleep sync at once (after the access was granted or a night was reset), without waiting for the next start. */
export function useSleepSyncNow() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const profile = useNutritionProfile().data?.profile;

  return useCallback(async () => {
    if (!token || !userId || !profile) return;
    try {
      await syncSleep({ profile, queryClient, token, userId });
    } catch (error) {
      showAlert("Schlaf konnte nicht berechnet werden", userErrorMessage(error));
    }
  }, [profile, queryClient, token, userId]);
}

/** Shown when Health Connect holds no sleep at all: Samsung Health only writes it after it was allowed to in its own settings. */
const NO_SLEEP_IN_HEALTH_CONNECT = "In Health Connect liegt noch kein Schlaf. Öffne Samsung Health, dann Einstellungen, Verbundene Dienste, Health Connect, und erlaube dort das Schreiben von Schlaf. Hol den Verlauf danach noch einmal.";

/** Takes the nights of the last 30 days from Health Connect (Samsung Health, a watch or a ring), then works out the recent ones. */
export function useSleepHistoryImport() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const { latencyMin } = useSleepSettings();
  const syncNow = useSleepSyncNow();
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (!token || !userId) return;
    setRunning(true);
    try {
      if (!(await requestSleepPermission())) {
        showAlert("Health Connect", "Ohne die Erlaubnis für Schlaf kann die App keine Nächte holen. Du kannst sie in Health Connect jederzeit erteilen.", undefined, { tone: "info" });
        return;
      }
      const { found, saved } = await importSleepHistory({ latencyMin, queryClient, token, userId });
      await syncNow();
      if (found === 0) {
        showAlert("Health Connect hat keinen Schlaf", NO_SLEEP_IN_HEALTH_CONNECT, undefined, { tone: "info" });
        return;
      }
      showToast({ text: saved === 0 ? "Keine neuen Nächte in Health Connect gefunden." : `${saved} ${saved === 1 ? "Nacht" : "Nächte"} übernommen.`, tone: saved === 0 ? "info" : "success" });
    } catch (error) {
      showAlert("Verlauf konnte nicht geholt werden", userErrorMessage(error));
    } finally {
      setRunning(false);
    }
  }, [latencyMin, queryClient, syncNow, token, userId]);

  return { run, running };
}

/** Takes the nights of the last year from the sleep file of a Samsung Health export (Einstellungen, Persönliche Daten herunterladen). */
export function useSleepFileImport() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const { latencyMin } = useSleepSettings();
  const syncNow = useSleepSyncNow();
  const [running, setRunning] = useState(false);

  const run = useCallback(async () => {
    if (!token || !userId) return;
    setRunning(true);
    try {
      const sessions = await pickSleepSessions();
      if (!sessions) return;
      const { found, saved } = await importSleepFile(sessions, { latencyMin, queryClient, token, userId });
      await syncNow();
      if (found === 0) {
        showAlert("Keine Nacht gefunden", "In der Datei steht keine Nacht von mindestens drei Stunden aus dem letzten Jahr.", undefined, { tone: "info" });
        return;
      }
      showToast({ text: saved === 0 ? "Keine neuen Nächte in der Datei gefunden." : `${saved} ${saved === 1 ? "Nacht" : "Nächte"} übernommen.`, tone: saved === 0 ? "info" : "success" });
    } catch (error) {
      showAlert("Datei konnte nicht gelesen werden", userErrorMessage(error));
    } finally {
      setRunning(false);
    }
  }, [latencyMin, queryClient, syncNow, token, userId]);

  return { run, running };
}

/** Changes of single nights. Every change shows in the lists at once and waits in the Health outbox without a connection. */
export function useSleepActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id) ?? "";
  const queryClient = useQueryClient();
  const syncNow = useSleepSyncNow();
  const updateProfile = useUpdateNutritionProfile();
  const { latencyMin } = useSleepSettings();
  const lastGuess = useSleepStore((state) => state.lastLatencyGuess);
  const setLastGuess = useSleepStore((state) => state.setLastLatencyGuess);

  const save = useCallback(
    async (day: string, input: SleepNightInput) => {
      const error = await saveNight(queryClient, token, userId, day, input);
      if (error) showAlert("Nacht konnte nicht gespeichert werden", userErrorMessage(error));
      return error === null;
    },
    [queryClient, token, userId]
  );

  /** The user set other times. Two equal corrections of the bedtime in a row teach the app the sleep latency. */
  const correct = useCallback(
    async (night: SleepNight, bedAt: string, wakeAt: string) => {
      const saved = await save(night.day, correctedNight(night, bedAt, wakeAt, createTempId(), latencyMin));
      if (!saved || night.source !== "PHONE") return saved;
      const phoneAwayAt = new Date(Date.parse(night.bedAt) - latencyMin * MS_PER_MIN).toISOString();
      const learned = learnLatency(lastGuess, phoneAwayAt, bedAt);
      setLastGuess(learned.remember);
      if (learned.latency !== null && learned.latency !== latencyMin) {
        updateProfile.mutate({ sleepLatencyMin: learned.latency });
        showToast({ text: `Einschlafzeit auf ${learned.latency} min gestellt, wie du sie zweimal korrigiert hast.`, tone: "info" });
      }
      return saved;
    },
    [lastGuess, latencyMin, save, setLastGuess, updateProfile]
  );

  const addManual = useCallback((day: string, bedAt: string, wakeAt: string) => save(day, manualNight(bedAt, wakeAt, createTempId())), [save]);

  const ignore = useCallback((night: SleepNight) => save(night.day, ignoredNight(night, createTempId(), latencyMin)), [latencyMin, save]);

  /** Forgets a correction or an ignored night and lets the app work the night out again. */
  const reset = useCallback(
    async (night: SleepNight) => {
      const error = await removeNight(queryClient, token, userId, night.day);
      if (error) showAlert("Nacht konnte nicht zurückgesetzt werden", userErrorMessage(error));
      else await syncNow();
    },
    [queryClient, syncNow, token, userId]
  );

  return { addManual, correct, ignore, reset };
}
