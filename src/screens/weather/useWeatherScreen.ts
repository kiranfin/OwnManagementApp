import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useShownWeatherPlace } from "../../hooks/useShownWeatherPlace";
import { useWeatherForecast } from "../../hooks/useWeatherForecast";
import { selectActiveWeatherLocation, useWeatherSettingsStore } from "../../store/weather.store";
import { duration } from "../../theme/motion";
import { upcomingHours, weatherOutlook } from "../../utils/weather";

/**
 * The detail tiles mount this long after the screen slid in. Mounting them takes the UI thread for a moment, and while the
 * curve draws and the week bars grow that made the bars jump ahead (half of their growth was skipped on the phone).
 */
const TILES_DELAY_MS = duration.slow * 2.5;

/** The forecast of the chosen place and the places to choose from, the same on the phone and in the Windows app. */
export function useWeatherScreen() {
  const queryClient = useQueryClient();
  const savedLocation = useWeatherSettingsStore(selectActiveWeatherLocation);
  const locations = useWeatherSettingsStore((state) => state.locations);
  const setActiveLocation = useWeatherSettingsStore((state) => state.setActiveLocation);
  const forecast = useWeatherForecast(72);
  const data = forecast.data;
  // The charts start their entrance once the screen slid in. The detail tiles sit below the fold and are heavy: they mount
  // after the entrance, so it opens at once and the animations get the frames.
  const settled = useAfterTransition();
  const tilesReady = useDebouncedValue(settled, TILES_DELAY_MS);
  // While another place loads, its predecessor stays visible but dimmed; the charts replay once the new forecast is there.
  const { replayKey, switching } = useShownWeatherPlace(savedLocation.id, Boolean(data) && !forecast.isPlaceholderData);

  // Recomputed only when new data arrives, so the chart animations do not restart on every render.
  const view = useMemo(() => {
    const now = new Date();
    const hourly = data?.hourly ?? [];
    return {
      hours: upcomingHours(hourly, now).slice(0, 24),
      now,
      outlook: weatherOutlook(hourly, now)
    };
  }, [data]);

  return {
    current: data?.current ?? null,
    data,
    forecast,
    locations,
    reload: () => {
      void queryClient.invalidateQueries({ queryKey: ["weather"] });
    },
    replayKey,
    savedLocation,
    setActiveLocation,
    settled,
    switching,
    tilesReady,
    today: data?.daily[0] ?? null,
    tomorrow: data?.daily[1] ?? null,
    view
  };
}
