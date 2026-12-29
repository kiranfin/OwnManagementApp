import {
  Activity,
  BookOpen,
  Bus,
  Cake,
  Cloud,
  Dices,
  GraduationCap,
  Home,
  ListTodo,
  LucideIcon,
  Newspaper,
  NotebookText,
  Server,
  ShoppingBasket,
  Sword,
  Trophy,
  Tv,
  Utensils
} from "../ui/icons";
import { TagTone } from "../ui/Tag";

/** One tile on the Module page. */
export type Module = {
  desc: string;
  icon: LucideIcon;
  id: string;
  label: string;
  /** Stack screen to open. Modules without a route are shown greyed out as "Bald verfügbar". */
  route?: string;
  /** Identity color of the module tile. */
  tone: TagTone;
};

/** Every module in its default order. */
export const modules: Module[] = [
  { id: "todos", label: "Todos", icon: ListTodo, tone: "blue", desc: "Lanes und Aufgaben", route: "TodosList" },
  { id: "household", label: "Haushalt", icon: Home, tone: "green", desc: "Routinen und Aufgaben", route: "Household" },
  { id: "shopping", label: "Einkauf", icon: ShoppingBasket, tone: "amber", desc: "Listen nach Markt", route: "Shopping" },
  { id: "notes", label: "Notizen", icon: NotebookText, tone: "stone", desc: "Markdown mit Tags", route: "NotesList" },
  { id: "watchlist", label: "Watchlist", icon: Tv, tone: "plum", desc: "Anime, Filme, Serien", route: "Watchlist" },
  { id: "weather", label: "Wetter", icon: Cloud, tone: "blue", desc: "Stündlich und UV", route: "Weather" },
  { id: "bus", label: "Bus und Bahn", icon: Bus, tone: "green", desc: "VVS Abfahrten", route: "Transit" },
  { id: "birthdays", label: "Geburtstage", icon: Cake, tone: "red", desc: "Erinnerungen", route: "Birthdays" },
  { id: "kantine", label: "Kantine", icon: Utensils, tone: "amber", desc: "Mensa Speiseplan", route: "Canteen" },
  { id: "news", label: "News", icon: Newspaper, tone: "stone", desc: "Tagesschau Kurzmeldungen", route: "News" },
  { id: "server", label: "Server", icon: Server, tone: "teal", desc: "Status deiner Server", route: "Server" },
  { id: "randomizer", label: "Randomizer", icon: Dices, tone: "plum", desc: "Zufällig entscheiden", route: "Randomizer" },
  { id: "health", label: "Health", icon: Activity, tone: "red", desc: "Kalorien und Wasser", route: "Health" },
  { id: "coc", label: "Clash of Clans", icon: Sword, tone: "amber", desc: "Krieg und Profil", route: "Coc" },
  { id: "tischtennis", label: "Tischtennis", icon: Trophy, tone: "green", desc: "Nächste Spiele", route: "Tischtennis" },
  { id: "uni", label: "Uni", icon: GraduationCap, tone: "green", desc: "Stundenplan und Abgaben", route: "Uni" },
  { id: "lectures", label: "Vorlesungen", icon: BookOpen, tone: "teal", desc: "Was noch zu lesen ist", route: "Lectures" }
];

export const moduleIds = modules.map((module) => module.id);

/** The sections of the sidebar in the Windows app, in their order there. Every module is in exactly one. */
export const moduleGroups: { ids: string[]; name: string }[] = [
  { name: "Alltag", ids: ["todos", "household", "shopping", "notes", "birthdays", "health"] },
  { name: "Uni", ids: ["uni", "lectures", "kantine", "bus"] },
  { name: "Freizeit", ids: ["watchlist", "news", "weather", "tischtennis", "coc", "randomizer"] },
  { name: "Technik", ids: ["server"] }
];
