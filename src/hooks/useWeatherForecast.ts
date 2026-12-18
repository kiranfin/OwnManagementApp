import { useQuery, useQueryClient } from "@tanstack/react-query";
import { weatherApi } from "../api/weather.api";
import { useAuthStore } from "../store/auth.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../store/weather.store";
import { freshestCachedData } from "../utils/cachedPlaceholder";
import { WeatherForecast } from "../types";

export function useWeatherForecast(forecastHours = 48) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const location = useWeatherSettingsStore(selectActiveWeatherLocation);
  const queryClient = useQueryClient();

  return useQuery({
    // Switching the location keeps the old forecast on screen until the new one is there. Opening Wetter (72 hours) shows the
    // forecast Heute already has for the place (24 hours) at once instead of a loader.
    placeholderData: (previous: WeatherForecast | undefined) =>
      previous ?? freshestCachedData<WeatherForecast>(queryClient, ["weather", "forecast", userId, location.latitude, location.longitude]),
    enabled: Boolean(token && userId && location),
    queryFn: () =>
      weatherApi.forecast(token ?? "", {
        forecastHours,
        label: location.label,
        latitude: location.latitude,
        longitude: location.longitude
      }),
    queryKey: ["weather", "forecast", userId, location.latitude, location.longitude, forecastHours],
    staleTime: 15 * 60 * 1000
  });
}
