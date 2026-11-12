import { apiRequest } from "./client";
import { WeatherForecast, WeatherLocationSearch } from "../types";

type ForecastParams = {
  latitude: number;
  longitude: number;
  forecastHours?: number;
  label?: string;
};

type LocationSearchParams = {
  query: string;
  count?: number;
  countryCode?: string;
  language?: string;
};

function buildQuery(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      searchParams.set(key, String(value));
    }
  });

  return searchParams.toString();
}

export const weatherApi = {
  forecast: (token: string, params: ForecastParams) =>
    apiRequest<WeatherForecast>(`/weather/forecast?${buildQuery(params)}`, { token }),
  searchLocations: (token: string, params: LocationSearchParams) =>
    apiRequest<WeatherLocationSearch>(
      `/weather/locations/search?${buildQuery({
        query: params.query,
        count: params.count,
        countryCode: params.countryCode,
        language: params.language
      })}`,
      { token }
    )
};
