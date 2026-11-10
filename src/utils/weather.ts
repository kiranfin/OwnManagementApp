import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun } from "../components/ui/icons";
import type { LucideIcon } from "../components/ui/icons";

export function formatTemperature(value: number | null | undefined) {
  if (typeof value !== "number") return "--°";
  return `${Math.round(value)}°`;
}

export function formatPercent(value: number | null | undefined) {
  if (typeof value !== "number") return "--";
  return `${Math.round(value)}%`;
}

export function formatWeatherTime(value: string) {
  return new Date(value).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

export function formatWeatherDay(value: string) {
  return new Date(value).toLocaleDateString("de-DE", { day: "2-digit", month: "short", weekday: "short" });
}

export function weatherIconForCode(code: number | null | undefined): LucideIcon {
  if (code === 0) return Sun;
  if (code === 1 || code === 2) return CloudSun;
  if (code === 3) return Cloud;
  if (code === 45 || code === 48) return CloudFog;
  if ([51, 53, 55, 56, 57].includes(code ?? -1)) return CloudDrizzle;
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code ?? -1)) return CloudRain;
  if ([71, 73, 75, 77, 85, 86].includes(code ?? -1)) return CloudSnow;
  if ([95, 96, 99].includes(code ?? -1)) return CloudLightning;
  return Cloud;
}
