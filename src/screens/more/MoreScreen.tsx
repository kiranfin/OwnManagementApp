import { Pressable, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import {
  Activity,
  Bus,
  Cake,
  Cloud,
  Dices,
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
} from "../../components/ui/icons";
import { IconTile } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StatusPill } from "../../components/ui/StatusPill";
import { TagTone } from "../../components/ui/Tag";
import { Text } from "../../components/ui/Text";
import { useServerAccess } from "../../hooks/useServer";

type Module = {
  desc: string;
  icon: LucideIcon;
  id: string;
  label: string;
  /** Stack screen to open. Modules without a route are shown greyed out as "Bald verfügbar". */
  route?: string;
  /** Identity color of the module tile. */
  tone: TagTone;
  /** Only shown when the backend says this account is the owner (OWNER_EMAILS). */
  ownerOnly?: boolean;
};

const modules: Module[] = [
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
  { id: "server", label: "Server", icon: Server, tone: "teal", desc: "Hetzner Status", route: "Server", ownerOnly: true },
  { id: "randomizer", label: "Randomizer", icon: Dices, tone: "plum", desc: "Zufällig entscheiden", route: "Randomizer" },
  { id: "health", label: "Health", icon: Activity, tone: "red", desc: "Kalorien" },
  { id: "coc", label: "Clash of Clans", icon: Sword, tone: "amber", desc: "Clan Tracker" },
  { id: "tischtennis", label: "Tischtennis", icon: Trophy, tone: "green", desc: "Eigenes Backend" }
];

function ModuleTile({ module, onPress }: { module: Module; onPress?: () => void }) {
  const available = Boolean(onPress);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !available }}
      className={`min-h-28 flex-1 gap-2.5 rounded-md border border-line bg-surface p-3.5 ${available ? "active:opacity-80" : "opacity-50"}`}
      disabled={!available}
      onPress={onPress}
    >
      <View className="flex-row items-start justify-between">
        <IconTile icon={module.icon} size={40} tone={module.tone} />
        {!available ? <StatusPill label="Bald" /> : null}
      </View>
      <View>
        <Text numberOfLines={1} variant="h6">
          {module.label}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {module.desc}
        </Text>
      </View>
    </Pressable>
  );
}

const COLUMNS = 2;

/** Splits the modules into rows of two. Percent widths in a wrapping row collapsed to one column, so rows are explicit. */
function toRows(items: Module[]): Module[][] {
  const rows: Module[][] = [];
  for (let index = 0; index < items.length; index += COLUMNS) {
    rows.push(items.slice(index, index + COLUMNS));
  }
  return rows;
}

function ModuleGrid({ items, onOpen }: { items: Module[]; onOpen?: (route: string) => void }) {
  return (
    <View className="gap-3">
      {toRows(items).map((row) => (
        <View className="flex-row gap-3" key={row[0].id}>
          {row.map((module) => (
            <ModuleTile
              key={module.id}
              module={module}
              onPress={onOpen && module.route ? () => onOpen(module.route ?? "") : undefined}
            />
          ))}
          {row.length < COLUMNS ? <View className="flex-1" /> : null}
        </View>
      ))}
    </View>
  );
}

type MoreNavigation = { navigate(route: string): void };

export function MoreScreen({ navigation }: { navigation: MoreNavigation }) {
  const serverAccess = useServerAccess();
  const visible = modules.filter((module) => !module.ownerOnly || serverAccess.data?.allowed);
  const available = visible.filter((module) => module.route);
  const upcoming = visible.filter((module) => !module.route);

  return (
    <Screen>
      <ScreenHeader title="Module" />

      <ModuleGrid items={available} onOpen={(route) => navigation.navigate(route)} />

      <View className="gap-2">
        <Text className="px-1" variant="h5">
          Bald verfügbar
        </Text>
        <ModuleGrid items={upcoming} />
      </View>
    </Screen>
  );
}
