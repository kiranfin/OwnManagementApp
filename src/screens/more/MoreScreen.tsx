import { Pressable, StyleSheet, Text, View } from "react-native";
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
  Server,
  ShoppingBasket,
  Sword,
  Trophy,
  Tv,
  Utensils
} from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StatusPill } from "../../components/ui/StatusPill";
import { SectionTitle } from "../../components/ui/Typography";
import { useServerAccess } from "../../hooks/useServer";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing } from "../../theme/tokens";

type Module = {
  color: string;
  desc: string;
  icon: LucideIcon;
  id: string;
  label: string;
  /** Stack screen to open. Modules without a route are shown greyed out as "Bald verfügbar". */
  route?: string;
  /** Only shown when the backend says this account is the owner (OWNER_EMAILS). */
  ownerOnly?: boolean;
};

const modules: Module[] = [
  { id: "todos", label: "Todos", icon: ListTodo, color: "#6366F1", desc: "Lanes und Aufgaben", route: "TodosList" },
  { id: "household", label: "Haushalt", icon: Home, color: "#10B981", desc: "Routinen und Aufgaben", route: "Household" },
  { id: "shopping", label: "Einkauf", icon: ShoppingBasket, color: "#14B8A6", desc: "Listen nach Markt", route: "Shopping" },
  { id: "watchlist", label: "Watchlist", icon: Tv, color: "#0EA5E9", desc: "Anime, Filme, Serien", route: "Watchlist" },
  { id: "weather", label: "Wetter", icon: Cloud, color: "#06B6D4", desc: "Stündlich und UV", route: "Weather" },
  { id: "bus", label: "Bus und Bahn", icon: Bus, color: "#6366F1", desc: "VVS Live", route: "Transit" },
  { id: "randomizer", label: "Randomizer", icon: Dices, color: "#8B5CF6", desc: "Zufällig entscheiden", route: "Randomizer" },
  { id: "birthdays", label: "Geburtstage", icon: Cake, color: "#F43F5E", desc: "Reminder", route: "Birthdays" },
  { id: "kantine", label: "Kantine", icon: Utensils, color: "#F97316", desc: "Mensa Speiseplan", route: "Canteen" },
  { id: "news", label: "News", icon: Newspaper, color: "#F59E0B", desc: "Tagesschau Kurzmeldungen", route: "News" },
  { id: "server", label: "Server", icon: Server, color: "#6E6E85", desc: "Hetzner Status", route: "Server", ownerOnly: true },
  { id: "coc", label: "Clash of Clans", icon: Sword, color: "#F59E0B", desc: "Clan Tracker" },
  { id: "health", label: "Health", icon: Activity, color: "#F43F5E", desc: "Kalorien" },
  { id: "tischtennis", label: "Tischtennis", icon: Trophy, color: "#10B981", desc: "Eigenes Backend" }
];

function ModuleCard({ module, onPress }: { module: Module; onPress?: () => void }) {
  const colors = useThemeColors();
  const Icon = module.icon;
  const available = Boolean(onPress);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !available }}
      disabled={!available}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        !available && styles.cardUnavailable,
        pressed && styles.pressed
      ]}
    >
      <View style={styles.cardTop}>
        <View style={[styles.icon, { backgroundColor: `${module.color}1F` }]}>
          <Icon color={module.color} size={20} />
        </View>
        {!available ? <StatusPill label="Bald" /> : null}
      </View>
      <View style={styles.cardText}>
        <Text numberOfLines={1} style={[styles.cardTitle, { color: colors.text }]}>
          {module.label}
        </Text>
        <Text numberOfLines={1} style={[styles.cardMeta, { color: colors.muted }]}>
          {module.desc}
        </Text>
      </View>
    </Pressable>
  );
}

export function MoreScreen({ navigation }: { navigation?: any }) {
  const serverAccess = useServerAccess();
  const visible = modules.filter((module) => !module.ownerOnly || serverAccess.data?.allowed);
  const available = visible.filter((module) => module.route);
  const upcoming = visible.filter((module) => !module.route);

  return (
    <Screen>
      <ScreenHeader title="Module" />

      <View style={styles.grid}>
        {available.map((module) => (
          <ModuleCard key={module.id} module={module} onPress={() => navigation?.navigate(module.route)} />
        ))}
      </View>

      <View style={styles.section}>
        <SectionTitle>Bald verfügbar</SectionTitle>
        <View style={styles.grid}>
          {upcoming.map((module) => (
            <ModuleCard key={module.id} module={module} />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 10,
    minHeight: 112,
    padding: 14,
    width: "48%"
  },
  cardMeta: {
    fontSize: 12,
    fontWeight: "500"
  },
  cardText: {
    gap: 2
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600"
  },
  cardTop: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  cardUnavailable: {
    opacity: 0.5
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between"
  },
  icon: {
    alignItems: "center",
    borderRadius: 13,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }]
  },
  section: {
    gap: spacing.sm,
    marginTop: spacing.sm
  }
});
