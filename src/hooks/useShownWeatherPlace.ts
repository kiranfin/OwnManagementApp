import { useState } from "react";

/**
 * Which place the forecast on screen belongs to. Wetter opens with Heute's forecast of the same place as placeholder; that is
 * no switch and must not be dimmed (it was, and the whole screen flickered from dim to bright when the own forecast came).
 * Only the previous place's forecast, kept while another place loads, counts as switching.
 *
 * `replayKey` changes once the new place's own forecast is there, so entrance animations replay on the new data and not on
 * the old one when the chip is tapped. Refreshes of the same place keep it.
 */
export function useShownWeatherPlace(locationId: string, hasOwnForecast: boolean) {
  const [loadedLocationId, setLoadedLocationId] = useState<string | null>(null);
  if (hasOwnForecast && loadedLocationId !== locationId) setLoadedLocationId(locationId);

  const loaded = hasOwnForecast ? locationId : loadedLocationId;
  return {
    replayKey: loaded ?? locationId,
    switching: loaded !== null && loaded !== locationId
  };
}
