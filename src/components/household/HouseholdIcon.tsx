import { Text } from "react-native";
import { type TextStyle } from "react-native";
import {
  Bath,
  BrushCleaning,
  Bubbles,
  Home as HomeIcon,
  Paintbrush,
  Recycle,
  Refrigerator,
  ShowerHead,
  Sparkles,
  SprayCan,
  Trash2,
  Utensils,
  WashingMachine
} from "lucide-react-native";
import { type LucideIcon } from "lucide-react-native";

export const defaultHouseholdIcon = "brush-cleaning";

export const householdLucideIcons = {
  bath: Bath,
  "brush-cleaning": BrushCleaning,
  bubbles: Bubbles,
  home: HomeIcon,
  paintbrush: Paintbrush,
  recycle: Recycle,
  refrigerator: Refrigerator,
  "shower-head": ShowerHead,
  sparkles: Sparkles,
  "spray-can": SprayCan,
  "trash-2": Trash2,
  utensils: Utensils,
  "washing-machine": WashingMachine
} satisfies Record<string, LucideIcon>;

export type HouseholdLucideIconKey = keyof typeof householdLucideIcons;

export const householdLucideIconOptions: { key: HouseholdLucideIconKey; label: string }[] = [
  { key: "brush-cleaning", label: "Putzen" },
  { key: "shower-head", label: "Bad" },
  { key: "washing-machine", label: "Wäsche" },
  { key: "trash-2", label: "Müll" },
  { key: "utensils", label: "Küche" },
  { key: "refrigerator", label: "Kühlschrank" },
  { key: "recycle", label: "Recycling" },
  { key: "bubbles", label: "Seife" },
  { key: "spray-can", label: "Spray" },
  { key: "bath", label: "Wanne" },
  { key: "paintbrush", label: "Pflege" },
  { key: "home", label: "Home" }
];

export const householdEmojiIconOptions = [
  "\u{1F9F9}",
  "\u{1FAA3}",
  "\u{1F6BF}",
  "\u{1FA9F}",
  "\u2744\uFE0F",
  "\u267B\uFE0F",
  "\u{1F9FA}",
  "\u{1F37D}\uFE0F",
  "\u{1F6C1}",
  "\u{1FAB4}",
  "\u{1F5D1}\uFE0F",
  "\u{1F9FD}",
  "\u{1F9FC}",
  "\u{1F9FD}",
  "\u{1F9F4}",
  "\u2728",
  "\u{1F3E0}",
  "\u{1F6CF}\uFE0F"
];

export function isLucideHouseholdIcon(icon: string): icon is HouseholdLucideIconKey {
  return icon in householdLucideIcons;
}

export function normalizeHouseholdIcon(icon: string) {
  return icon.trim() || defaultHouseholdIcon;
}

export function inferHouseholdIcon(title: string): HouseholdLucideIconKey {
  const normalized = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (normalized.includes("bad") || normalized.includes("wc") || normalized.includes("dusche")) return "shower-head";
  if (normalized.includes("kuche") || normalized.includes("spul") || normalized.includes("geschirr")) return "utensils";
  if (normalized.includes("kuhlschrank")) return "refrigerator";
  if (normalized.includes("wasch")) return "washing-machine";
  if (normalized.includes("mull")) return "trash-2";
  if (normalized.includes("recycl")) return "recycle";
  if (normalized.includes("staub") || normalized.includes("saug") || normalized.includes("wisch")) return "brush-cleaning";
  return defaultHouseholdIcon;
}

export function householdIconValue(task: { icon: string | null; title: string }) {
  return task.icon?.trim() || inferHouseholdIcon(task.title);
}

export function HouseholdIcon({
  color,
  icon,
  size = 18,
  textStyle
}: {
  color: string;
  icon: string;
  size?: number;
  textStyle?: TextStyle;
}) {
  if (isLucideHouseholdIcon(icon)) {
    const Icon = householdLucideIcons[icon];
    return <Icon color={color} size={size} strokeWidth={2.4} />;
  }

  return <Text style={textStyle}>{icon}</Text>;
}
