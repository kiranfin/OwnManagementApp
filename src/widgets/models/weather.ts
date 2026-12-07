import { WeatherForecast } from "../../types";
import { formatTemperature, formatWeekdayShort, upcomingHours, weatherKindForCode, weatherOutlook, WeatherKind } from "../../utils/weather";

export type HourView = { isWet: boolean; kind: WeatherKind; label: string; temperature: string };

export type DayView = {
  /** Where the range bar starts and how long it is, 0 to 1 of the bar width. */
  barLeft: number;
  barWidth: number;
  high: string;
  kind: WeatherKind;
  low: string;
  weekday: string;
};

export type WeatherView = {
  dayRange: string;
  days: DayView[];
  feelsLike: string;
  hours: HourView[];
  kind: WeatherKind;
  place: string;
  /** "Regen ab 15 Uhr" or "Nächste 12 h trocken". */
  rainShort: string;
  /** The longer sentence of the 4x4 layout, "Regen ab 15 Uhr, bis zu 80 %". */
  rainTitle: string;
  rainy: boolean;
  temperature: string;
};

const HOURS_SHOWN = 6;
const DAYS_SHOWN = 4;
const WET_FROM_PERCENT = 50;

/** Icons that mean precipitation get the blue accent in the hour strip. */
function isWetKind(kind: WeatherKind) {
  return kind === "drizzle" || kind === "rain" || kind === "snow" || kind === "thunder";
}

function hourViews(forecast: WeatherForecast, now: Date): HourView[] {
  return upcomingHours(forecast.hourly, now)
    .slice(0, HOURS_SHOWN)
    .map((hour, index) => {
      const kind = weatherKindForCode(hour.weatherCode, hour.isDay);
      return {
        isWet: isWetKind(kind) || (hour.precipitationProbabilityPercent ?? 0) >= WET_FROM_PERCENT,
        kind,
        label: index === 0 ? "Jetzt" : String(new Date(hour.time).getHours()),
        temperature: formatTemperature(hour.temperatureC)
      };
    });
}

function dayViews(forecast: WeatherForecast): DayView[] {
  const days = forecast.daily.slice(1, 1 + DAYS_SHOWN);
  const lows = days.map((day) => day.temperatureMinC).filter((value): value is number => typeof value === "number");
  const highs = days.map((day) => day.temperatureMaxC).filter((value): value is number => typeof value === "number");
  const min = Math.min(...lows);
  const span = Math.max(...highs) - min || 1;

  return days.map((day) => {
    const low = day.temperatureMinC ?? min;
    const high = day.temperatureMaxC ?? low;
    return {
      barLeft: (low - min) / span,
      barWidth: Math.max((high - low) / span, 0.08),
      high: formatTemperature(day.temperatureMaxC),
      kind: weatherKindForCode(day.weatherCode, true),
      low: formatTemperature(day.temperatureMinC),
      weekday: formatWeekdayShort(day.date)
    };
  });
}

/** Everything the weather widget shows, built from a forecast. Null without current conditions. */
export function buildWeatherView(forecast: WeatherForecast, fallbackPlace: string, now: Date): WeatherView | null {
  const current = forecast.current;
  if (!current) return null;
  const outlook = weatherOutlook(forecast.hourly, now);
  const today = forecast.daily[0];

  return {
    dayRange: `H ${formatTemperature(today?.temperatureMaxC)} T ${formatTemperature(today?.temperatureMinC)}`,
    days: dayViews(forecast),
    feelsLike: formatTemperature(current.apparentTemperatureC),
    hours: hourViews(forecast, now),
    kind: weatherKindForCode(current.weatherCode, current.isDay),
    place: forecast.location.label?.split(",")[0].trim() || fallbackPlace,
    rainShort: outlook?.short ?? "Kein Regen in Sicht",
    rainTitle: outlook?.title ?? "Kein Regen in Sicht",
    rainy: outlook?.wet ?? false,
    temperature: formatTemperature(current.temperatureC)
  };
}
