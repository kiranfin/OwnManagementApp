import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { nutritionApi } from "../api/nutrition.api";
import { removeBrushing, saveBrushing } from "../health/brushingSave";
import { createTempId } from "../offline/tempId";
import { showAlert } from "../store/alert.store";
import { useAuthStore } from "../store/auth.store";
import { BrushingSession } from "../types";
import { brushingToday, DEFAULT_BRUSH_GOAL_SEC, DEFAULT_BRUSH_PER_DAY, historyRange, manualStart, sessionsByDay } from "../utils/brushing";
import { brushingKey } from "../utils/brushingCache";
import { deleteWithUndo } from "../utils/deleteWithUndo";
import { userErrorMessage } from "../utils/errors";
import { useNutritionProfile } from "./useNutritionProfile";

/** Brushings of a range of days from the backend, oldest first. */
export function useBrushingSessions(from: string, to: string) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    enabled: Boolean(token && userId),
    // A new range keeps the last one on screen until it arrived, instead of flashing a skeleton.
    placeholderData: keepPreviousData,
    queryFn: () => nutritionApi.brushing(token ?? "", from, to),
    queryKey: brushingKey(userId, from, to)
  });
}

/** The history that holds `day`, grouped by day. Page, Tagebuch and Heute share it for the current period. */
export function useBrushingHistory(day: string) {
  const today = brushingToday();
  const { from, to } = historyRange(day, today);
  const query = useBrushingSessions(from, to);
  const byDay = useMemo(() => (query.data ? sessionsByDay(query.data) : null), [query.data]);
  return { byDay, query };
}

/** The wanted duration and brushings per day, with the defaults while the profile loads. */
export function useBrushingGoal() {
  const profile = useNutritionProfile().data?.profile;
  return { goalSec: profile?.brushGoalSec ?? DEFAULT_BRUSH_GOAL_SEC, perDay: profile?.brushPerDay ?? DEFAULT_BRUSH_PER_DAY };
}

/** Typing in and deleting brushings. Both show at once and wait in the Health outbox without a connection. */
export function useBrushingActions() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id) ?? "";
  const queryClient = useQueryClient();

  /** `minutes` is the time of day, before 05:00 it means the night after `day`. */
  const addManual = useCallback(
    async (day: string, minutes: number, durationSec: number) => {
      const startedAt = manualStart(day, minutes).toISOString();
      const error = await saveBrushing(queryClient, token, userId, { clientId: createTempId(), day, durationSec, source: "MANUAL", startedAt });
      if (error) showAlert("Eintrag konnte nicht gespeichert werden", userErrorMessage(error));
    },
    [queryClient, token, userId]
  );

  const remove = useCallback(
    (session: BrushingSession) =>
      void deleteWithUndo<BrushingSession[]>({
        change: (sessions) => sessions.filter((entry) => entry.id !== session.id),
        errorTitle: "Eintrag konnte nicht gelöscht werden",
        filters: { queryKey: ["nutrition", userId, "brushing"] },
        queryClient,
        request: () => removeBrushing(queryClient, token, userId, session.id),
        text: "Putzen gelöscht"
      }),
    [queryClient, token, userId]
  );

  return { addManual, remove };
}
