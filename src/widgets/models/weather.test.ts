import { WeatherDay, WeatherForecast, WeatherHour } from "../../types";
import { buildWeatherView } from "./weather";

// The lucide icons of the app are ES modules that jest does not load, and this model never draws them.
jest.mock("../../components/ui/icons", () => ({}));

const NOW = new Date(2026, 11, 7, 13, 30);

function hour(hourOfDay: number, patch: Partial<WeatherHour> = {}): WeatherHour {
  return {
    apparentTemperatureC: 0,
    cloudCoverPercent: 0,
    isDay: true,
    precipitationMm: 0,
    precipitationProbabilityPercent: 0,
    rainMm: 0,
    relativeHumidityPercent: 50,
    showersMm: 0,
    snowfallCm: 0,
    temperatureC: 4,
    time: new Date(2026, 11, 7, hourOfDay).toISOString(),
    uvIndex: 0,
    weatherCode: 3,
    weatherLabel: "",
    windDirectionDegrees: 0,
    windGustsKmh: 0,
    windSpeedKmh: 0,
    ...patch
  };
}

function day(offset: number, min: number, max: number): WeatherDay {
  return {
    date: new Date(2026, 11, 7 + offset).toISOString(),
    precipitationProbabilityMaxPercent: 0,
    precipitationSumMm: 0,
    sunrise: null,
    sunset: null,
    temperatureMaxC: max,
    temperatureMinC: min,
    uvIndexMax: 0,
    weatherCode: 0,
    weatherLabel: "",
    windSpeedMaxKmh: 0
  };
}

const forecast: WeatherForecast = {
  current: {
    apparentTemperatureC: 0,
    cloudCoverPercent: 0,
    isDay: true,
    precipitationMm: 0,
    relativeHumidityPercent: 50,
    temperatureC: 3.4,
    time: NOW.toISOString(),
    uvIndex: 0,
    weatherCode: 3,
    weatherLabel: "",
    windDirectionDegrees: 0,
    windGustsKmh: 0,
    windSpeedKmh: 0
  },
  daily: [day(0, 1, 6), day(1, 0, 5), day(2, -2, 4), day(3, -1, 6), day(4, 2, 8), day(5, 0, 3)],
  generatedAt: NOW.toISOString(),
  hourly: [
    hour(12),
    hour(13),
    hour(14, { temperatureC: 5 }),
    hour(15, { precipitationProbabilityPercent: 80, temperatureC: 6, weatherCode: 63 }),
    hour(16, { precipitationProbabilityPercent: 80, weatherCode: 63 }),
    hour(17, { weatherCode: 63 }),
    hour(18),
    hour(19)
  ],
  location: { elevationM: null, label: "Vaihingen, Stuttgart", latitude: 0, longitude: 0, timezone: null, timezoneAbbreviation: null },
  provider: "open-meteo",
  units: { precipitation: "mm", snowfall: "cm", temperature: "celsius", uvIndex: "index", windSpeed: "km/h" }
};

describe("buildWeatherView", () => {
  const view = buildWeatherView(forecast, "Stuttgart", NOW);

  it("rounds the temperatures and reads the place from the forecast", () => {
    expect(view?.temperature).toBe("3°");
    expect(view?.feelsLike).toBe("0°");
    expect(view?.dayRange).toBe("H 6° T 1°");
    expect(view?.place).toBe("Vaihingen");
  });

  it("uses the rain sentence of the Heute widget", () => {
    expect(view?.rainShort).toBe("Regen ab 15 Uhr");
    expect(view?.rainy).toBe(true);
  });

  it("starts the hour strip with Jetzt and marks wet hours", () => {
    expect(view?.hours.map((entry) => entry.label)).toEqual(["Jetzt", "14", "15", "16", "17", "18"]);
    expect(view?.hours.map((entry) => entry.isWet)).toEqual([false, false, true, true, true, false]);
  });

  it("shows the next four days with a range bar inside the shared span", () => {
    expect(view?.days).toHaveLength(4);
    expect(view?.days[0].weekday).toBe("Di");
    const widest = view?.days[2];
    expect(widest?.barLeft).toBeGreaterThanOrEqual(0);
    expect((widest?.barLeft ?? 0) + (widest?.barWidth ?? 0)).toBeLessThanOrEqual(1.0001);
  });

  it("falls back to the saved place name and is null without current conditions", () => {
    expect(buildWeatherView({ ...forecast, location: { ...forecast.location, label: null } }, "Stuttgart", NOW)?.place).toBe("Stuttgart");
    expect(buildWeatherView({ ...forecast, current: null }, "Stuttgart", NOW)).toBeNull();
  });
});
