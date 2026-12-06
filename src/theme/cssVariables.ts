// Type only import: the theme build script runs this file with plain Node, which cannot resolve extensionless paths.
import type { Tokens } from "./palette";

/** Tokens that already have a HeroUI variable under another name (see heroVariables). */
const MAPPED_TO_HERO = new Set<string>([
  "paper",
  "surface",
  "surfaceSunken",
  "line",
  "ink",
  "scrim",
  "success",
  "warning",
  "danger",
  "onSuccess",
  "onWarning",
  "onDanger"
]);

/** Accent tokens that are written under their own names above (accent, accent-foreground, focus) or below. */
const ACCENT_KEYS = new Set<string>(["accent", "onAccent", "accentSoft", "accentText", "focus"]);

/** HeroUI variables, mapped per heroui-native.md of the Design System. */
function heroVariables(t: Tokens): Record<string, string> {
  return {
    background: t.paper,
    foreground: t.ink,
    surface: t.surface,
    "surface-foreground": t.ink,
    "surface-secondary": t.surfaceSunken,
    "surface-secondary-foreground": t.ink,
    "surface-tertiary": t.surfaceSunken,
    "surface-tertiary-foreground": t.ink,
    overlay: t.surface,
    "overlay-foreground": t.ink,
    backdrop: t.scrim,
    muted: t.inkMuted,
    default: t.surfaceSunken,
    "default-foreground": t.inkSoft,
    accent: t.accent,
    "accent-foreground": t.onAccent,
    "field-background": t.surfaceSunken,
    "field-foreground": t.ink,
    "field-placeholder": t.inkMuted,
    "field-border": "transparent",
    segment: t.surface,
    "segment-foreground": t.ink,
    success: t.success,
    "success-foreground": t.onSuccess,
    warning: t.warning,
    "warning-foreground": t.onWarning,
    danger: t.danger,
    "danger-foreground": t.onDanger,
    border: t.line,
    separator: t.line,
    focus: t.focus,
    link: t.accentText,
    "surface-shadow": "0 0 0 0 transparent",
    "field-shadow": "0 0 0 0 transparent"
  };
}

/** Extra semantic variables that HeroUI has no equivalent for. */
function extraVariables(t: Tokens): Record<string, string> {
  const extra: Record<string, string> = {};
  for (const key of Object.keys(t) as (keyof Tokens)[]) {
    if (!MAPPED_TO_HERO.has(key) && !ACCENT_KEYS.has(key)) extra[kebab(key)] = t[key];
  }
  extra["accent-soft"] = t.accentSoft;
  extra["accent-text"] = t.accentText;
  return extra;
}

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

/** Every CSS variable of one resolved token set, names with the leading "--". */
export function themeVariables(tokens: Tokens): Record<string, string> {
  const variables = { ...heroVariables(tokens), ...extraVariables(tokens) };
  return Object.fromEntries(Object.entries(variables).map(([name, value]) => [`--${name}`, value]));
}
