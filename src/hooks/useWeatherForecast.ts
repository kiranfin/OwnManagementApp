import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { weatherApi } from "../api/weather.api";
import { useAuthStore } from "../store/auth.store";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../store/weather.store";

export function useWeatherForecast(forecastHours = 48) {
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const location = useWeatherSettingsStore(selectActiveWeatherLocation);

  return useQuery({
    // Switching the location keeps the old forecast on screen until the new one is there.
    placeholderData: keepPreviousData,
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
