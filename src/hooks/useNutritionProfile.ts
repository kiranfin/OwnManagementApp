import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { NutritionProfile, NutritionProfileResponse } from "../types";
import { userErrorMessage } from "../utils/errors";
import { applyOptimistic, CacheSnapshot, restoreSnapshot } from "../utils/optimistic";

/** Body data, goals and the computed kcal goal. */
export function useNutritionProfile() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({ enabled: Boolean(token && userId), queryFn: () => nutritionApi.profile(token ?? ""), queryKey: ["nutrition", userId, "profile"] });
}

const PROFILE_KEY = ["nutrition", "profile-update"] as const;

/**
 * Saves a part of the profile. The profile in the cache changes at once (segments, chips, switches and the water
 * stepper move with the tap, quick taps on a stepper add up), `computed` follows with the answer. The goal changes
 * everywhere (diary, Heute), so the day queries are loaded again once the last save has arrived.
 */
export function useUpdateNutritionProfile() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const profileFilter = { exact: true, queryKey: ["nutrition", userId, "profile"] };

  return useMutation<NutritionProfileResponse, Error, Partial<NutritionProfile>, { snapshot: CacheSnapshot }>({
    mutationFn: (patch) => nutritionApi.updateProfile(token, patch),
    mutationKey: PROFILE_KEY,
    onError: (error, _patch, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
      showAlert("Ziele konnten nicht gespeichert werden", userErrorMessage(error));
    },
    onMutate: async (patch) => ({
      snapshot: await applyOptimistic<NutritionProfileResponse>(queryClient, profileFilter, (current) => ({ ...current, profile: { ...current.profile, ...patch } }))
    }),
    onSuccess: (response) => {
      // The current save counts itself. With another one still running, its taps are newer than this answer.
      if (queryClient.isMutating({ mutationKey: PROFILE_KEY }) > 1) return;
      queryClient.setQueryData(profileFilter.queryKey, response);
      void queryClient.invalidateQueries({ queryKey: ["nutrition", userId, "day"] });
      void queryClient.invalidateQueries({ queryKey: ["nutrition", userId, "stats"] });
    }
  });
}
