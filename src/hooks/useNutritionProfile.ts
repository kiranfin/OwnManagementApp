import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { nutritionApi } from "../api/nutrition.api";
import { useAuthStore } from "../store/auth.store";
import { NutritionProfile } from "../types";
import { userErrorMessage } from "../utils/errors";

/** Body data, goals and the computed kcal goal. */
export function useNutritionProfile() {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({ enabled: Boolean(token && userId), queryFn: () => nutritionApi.profile(token ?? ""), queryKey: ["nutrition", userId, "profile"] });
}

/** Saves a part of the profile. The goal changes everywhere (diary, Heute), so the day queries are loaded again. */
export function useUpdateNutritionProfile() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (patch: Partial<NutritionProfile>) => nutritionApi.updateProfile(token, patch),
    onError: (error) => Alert.alert("Ziele konnten nicht gespeichert werden", userErrorMessage(error)),
    onSuccess: (response) => {
      queryClient.setQueryData(["nutrition", userId, "profile"], response);
      void queryClient.invalidateQueries({ queryKey: ["nutrition", userId, "day"] });
      void queryClient.invalidateQueries({ queryKey: ["nutrition", userId, "stats"] });
    }
  });
}
