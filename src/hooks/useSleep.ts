import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { nutritionApi } from "../api/nutrition.api";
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
      const saved = await save(night.day, correctedNight(night, bedAt, wakeAt, createTempId()));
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

  const ignore = useCallback((night: SleepNight) => save(night.day, ignoredNight(night, createTempId())), [save]);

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
