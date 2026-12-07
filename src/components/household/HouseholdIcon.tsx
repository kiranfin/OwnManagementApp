import { Text } from "react-native";
import { type TextStyle } from "react-native";
import {
  Armchair,
  Baby,
  Bath,
  BedDouble,
  Blinds,
  Brush,
  BrushCleaning,
  Bubbles,
  Car,
  Cat,
  Coffee,
  CookingPot,
  Dog,
  Droplets,
  DoorOpen,
  Fan,
  Fence,
  Flower2,
  GlassWater,
  Hammer,
  Heart,
  Home as HomeIcon,
  KeyRound,
  LampFloor,
  Leaf,
  Lightbulb,
  Microwave,
  Package,
  Paintbrush,
  PawPrint,
  Pill,
  PlugZap,
  Recycle,
  Refrigerator,
  ShoppingCart,
  ShowerHead,
  Shirt,
  Sofa,
  Sparkles,
  SprayCan,
  Sprout,
  Star,
  Sun,
  Thermometer,
  Toilet,
  Trash2,
  TreePine,
  Utensils,
  WashingMachine,
  Wind,
  Wrench
} from "../ui/icons";
import type { LucideIcon } from "../ui/icons";

export const defaultHouseholdIcon = "brush-cleaning";

export const householdLucideIcons = {
  armchair: Armchair,
  baby: Baby,
  bath: Bath,
  "bed-double": BedDouble,
  blinds: Blinds,
  brush: Brush,
  "brush-cleaning": BrushCleaning,
  bubbles: Bubbles,
  car: Car,
  cat: Cat,
  coffee: Coffee,
  "cooking-pot": CookingPot,
  dog: Dog,
  "door-open": DoorOpen,
  droplets: Droplets,
  fan: Fan,
  fence: Fence,
  "flower-2": Flower2,
  "glass-water": GlassWater,
  hammer: Hammer,
  heart: Heart,
  home: HomeIcon,
  "key-round": KeyRound,
  "lamp-floor": LampFloor,
  leaf: Leaf,
  lightbulb: Lightbulb,
  microwave: Microwave,
  package: Package,
  paintbrush: Paintbrush,
  "paw-print": PawPrint,
  pill: Pill,
  "plug-zap": PlugZap,
  recycle: Recycle,
  refrigerator: Refrigerator,
  shirt: Shirt,
  "shopping-cart": ShoppingCart,
  "shower-head": ShowerHead,
  sofa: Sofa,
  sparkles: Sparkles,
  "spray-can": SprayCan,
  sprout: Sprout,
  star: Star,
  sun: Sun,
  thermometer: Thermometer,
  toilet: Toilet,
  "trash-2": Trash2,
  "tree-pine": TreePine,
  utensils: Utensils,
  "washing-machine": WashingMachine,
  wind: Wind,
  wrench: Wrench
} satisfies Record<string, LucideIcon>;

export type HouseholdLucideIconKey = keyof typeof householdLucideIcons;

type HouseholdIconOption = { key: HouseholdLucideIconKey; label: string };

/** Picker sections, so the long icon list stays easy to scan. */
export const householdIconGroups: { label: string; options: HouseholdIconOption[] }[] = [
  {
    label: "Putzen",
    options: [
      { key: "brush-cleaning", label: "Putzen" },
      { key: "sparkles", label: "Glänzend" },
      { key: "spray-can", label: "Spray" },
      { key: "bubbles", label: "Seife" },
      { key: "paintbrush", label: "Pflege" },
      { key: "brush", label: "Bürste" },
      { key: "wind", label: "Lüften" },
      { key: "droplets", label: "Wasser" }
    ]
  },
  {
    label: "Bad und Wäsche",
    options: [
      { key: "shower-head", label: "Dusche" },
      { key: "bath", label: "Wanne" },
      { key: "toilet", label: "WC" },
      { key: "washing-machine", label: "Wäsche" },
      { key: "shirt", label: "Kleidung" }
    ]
  },
  {
    label: "Küche und Müll",
    options: [
      { key: "utensils", label: "Küche" },
      { key: "refrigerator", label: "Kühlschrank" },
      { key: "microwave", label: "Mikrowelle" },
      { key: "cooking-pot", label: "Kochen" },
      { key: "coffee", label: "Kaffeemaschine" },
      { key: "glass-water", label: "Trinken" },
      { key: "trash-2", label: "Müll" },
      { key: "recycle", label: "Recycling" }
    ]
  },
  {
    label: "Wohnen",
    options: [
      { key: "home", label: "Zuhause" },
      { key: "sofa", label: "Sofa" },
      { key: "armchair", label: "Sessel" },
      { key: "bed-double", label: "Bett" },
      { key: "lamp-floor", label: "Lampe" },
      { key: "lightbulb", label: "Licht" },
      { key: "blinds", label: "Jalousie" },
      { key: "door-open", label: "Tür" },
      { key: "key-round", label: "Schlüssel" },
      { key: "fan", label: "Ventilator" },
      { key: "thermometer", label: "Heizung" }
    ]
  },
  {
    label: "Draußen und Tiere",
    options: [
      { key: "flower-2", label: "Blumen" },
      { key: "sprout", label: "Pflanzen" },
      { key: "leaf", label: "Laub" },
      { key: "tree-pine", label: "Garten" },
      { key: "fence", label: "Zaun" },
      { key: "sun", label: "Sonne" },
      { key: "dog", label: "Hund" },
      { key: "cat", label: "Katze" },
      { key: "paw-print", label: "Haustier" },
      { key: "car", label: "Auto" }
    ]
  },
  {
    label: "Sonstiges",
    options: [
      { key: "wrench", label: "Reparatur" },
      { key: "hammer", label: "Werkzeug" },
      { key: "plug-zap", label: "Strom" },
      { key: "package", label: "Paket" },
      { key: "shopping-cart", label: "Einkauf" },
      { key: "pill", label: "Medizin" },
      { key: "baby", label: "Kind" },
      { key: "heart", label: "Herz" },
      { key: "star", label: "Stern" }
    ]
  }
];

const householdIconLabels = new Map<string, string>(householdIconGroups.flatMap((group) => group.options.map((option) => [option.key, option.label] as const)));

/** Readable name of an icon for the picker summary, emojis are their own name. */
export function householdIconLabel(icon: string) {
  return householdIconLabels.get(icon) ?? icon;
}

export const householdEmojiIconOptions = [
  "🧹",
  "🪣",
  "🚿",
  "🪟",
  "❄️",
  "♻️",
  "🧺",
  "🍽️",
  "🛁",
  "🪴",
  "🗑️",
  "🧽",
  "🧼",
  "🧴",
  "✨",
  "🏠",
  "🛏️",
  "🛒",
  "🐶",
  "🐱",
  "🚗",
  "💡",
  "🔧",
  "📦"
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
