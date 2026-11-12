import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun } from "../components/ui/icons";
import type { LucideIcon } from "../components/ui/icons";
import type { StatusTone } from "../components/ui/StatusPill";
import { WeatherHour } from "../types";

export function formatTemperature(value: number | null | undefined) {
  if (typeof value !== "number") return "--°";
  return `${Math.round(value)}°`;
}

export function formatPercent(value: number | null | undefined) {
  if (typeof value !== "number") return "--";
  return `${Math.round(value)} %`;
}

export function formatWeatherTime(value: string) {
  return new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

export function formatWeatherDay(value: string) {
  return new Date(value).toLocaleDateString("de-DE", { day: "2-digit", month: "short", weekday: "short" });
}

/** "Fr" for a date. */
export function formatWeekdayShort(value: string | Date) {
  return new Date(value).toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "");
}

/** "13.11." for a date. */
export function formatShortDate(value: string) {
  const date = new Date(value);
  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.`;
}

/** "4,2 mm" */
export function formatMillimeters(value: number | null | undefined) {
  if (typeof value !== "number") return "-- mm";
  if (value === 0) return "0 mm";
  return `${value.toLocaleString("de-DE", { maximumFractionDigits: 1, minimumFractionDigits: value < 10 ? 1 : 0 })} mm`;
}

/** "2 h 32 min" */
export function formatDuration(milliseconds: number) {
  const minutes = Math.max(0, Math.round(milliseconds / 60000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  if (!rest) return `${hours} h`;
  return `${hours} h ${rest} min`;
}

const compassNames = ["Nord", "Nordost", "Ost", "Südost", "Süd", "Südwest", "West", "Nordwest"];

/** Open-Meteo gives the direction the wind comes from, in degrees. */
export function windDirectionName(degrees: number | null | undefined) {
  if (typeof degrees !== "number") return null;
  return compassNames[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}

export function uvLevel(value: number | null | undefined): { label: string; tone: StatusTone } {
  const uv = typeof value === "number" ? value : 0;
  if (uv < 3) return { label: "Niedrig", tone: "success" };
  if (uv < 6) return { label: "Mäßig", tone: "warning" };
  if (uv < 8) return { label: "Hoch", tone: "warning" };
  if (uv < 11) return { label: "Sehr hoch", tone: "danger" };
  return { label: "Extrem", tone: "danger" };
}

/** The shapes the animated icon knows. Night variants only exist for clear and partly cloudy skies. */
export type WeatherKind = "sun" | "moon" | "cloudSun" | "cloudMoon" | "cloud" | "fog" | "drizzle" | "rain" | "snow" | "thunder";

const drizzleCodes = [51, 53, 55, 56, 57];
const rainCodes = [61, 63, 65, 66, 67, 80, 81, 82];
const snowCodes = [71, 73, 75, 77, 85, 86];
const thunderCodes = [95, 96, 99];

export function weatherKindForCode(code: number | null | undefined, isDay: boolean | null = true): WeatherKind {
  const night = isDay === false;
  if (code === 0) return night ? "moon" : "sun";
  if (code === 1 || code === 2) return night ? "cloudMoon" : "cloudSun";
  if (code === 45 || code === 48) return "fog";
  if (drizzleCodes.includes(code ?? -1)) return "drizzle";
  if (rainCodes.includes(code ?? -1)) return "rain";
  if (snowCodes.includes(code ?? -1)) return "snow";
  if (thunderCodes.includes(code ?? -1)) return "thunder";
  return "cloud";
}

const staticIcons: Record<WeatherKind, LucideIcon> = {
  cloud: Cloud,
  cloudMoon: CloudMoon,
  cloudSun: CloudSun,
  drizzle: CloudDrizzle,
  fog: CloudFog,
  moon: Moon,
  rain: CloudRain,
  snow: CloudSnow,
  sun: Sun,
  thunder: CloudLightning
};

/** Static icon for lists. Pass isDay to get the moon variants at night. */
export function weatherIconForCode(code: number | null | undefined, isDay: boolean | null = true): LucideIcon {
  return staticIcons[weatherKindForCode(code, isDay)];
}

/** Hours from the current one on. The forecast starts at midnight, so earlier hours are dropped. */
export function upcomingHours(hours: WeatherHour[], now = new Date()) {
  const currentHour = new Date(now);
  currentHour.setMinutes(0, 0, 0);
  return hours.filter((hour) => new Date(hour.time).getTime() >= currentHour.getTime());
}

function isWetHour(hour: WeatherHour) {
  return (hour.precipitationProbabilityPercent ?? 0) >= 50 || (hour.precipitationMm ?? 0) >= 0.3;
}

function hourOf(hour: WeatherHour) {
  return `${new Date(hour.time).getHours()} Uhr`;
}

export type WeatherOutlook = {
  /** One line for the Heute card, e.g. "Regen ab 17 Uhr". */
  short: string;
  subtitle: string;
  title: string;
  wet: boolean;
};

/** Short rain outlook for the next 12 hours, built from the hourly forecast. */
export function weatherOutlook(hours: WeatherHour[], now = new Date()): WeatherOutlook | null {
  const next = upcomingHours(hours, now).slice(0, 12);
  if (!next.length) return null;

  const firstWet = next.findIndex(isWetHour);
  if (firstWet === -1) {
    const maxChance = Math.max(...next.map((hour) => hour.precipitationProbabilityPercent ?? 0));
    return {
      short: "Nächste 12 h trocken",
      subtitle: maxChance > 0 ? `Regenrisiko höchstens ${Math.round(maxChance)} %` : "Kein Regen in Sicht",
      title: "Die nächsten 12 Stunden trocken",
      wet: false
    };
  }

  const wetHour = next[firstWet];
  const word = snowCodes.includes(wetHour.weatherCode ?? -1) ? "Schnee" : "Regen";
  const dryAgain = next.findIndex((hour, index) => index > firstWet && !isWetHour(hour));
  const wetHours = next.slice(firstWet, dryAgain === -1 ? undefined : dryAgain);
  const maxChance = Math.max(...wetHours.map((hour) => hour.precipitationProbabilityPercent ?? 0));
  const subtitle = dryAgain === -1 ? "Hält bis mindestens in die Nacht an" : `Gegen ${hourOf(next[dryAgain])} wieder trocken`;

  if (firstWet === 0) {
    return { short: `${word} gerade`, subtitle, title: `${word} gerade, bis zu ${Math.round(maxChance)} %`, wet: true };
  }

  return {
    short: `${word} ab ${hourOf(wetHour)}`,
    subtitle,
    title: `${word} ab ${hourOf(wetHour)}, bis zu ${Math.round(maxChance)} %`,
    wet: true
  };
}
