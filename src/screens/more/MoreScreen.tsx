import { StyleSheet, Text, View } from "react-native";
import {
  Activity,
  Bus,
  Cloud,
  Dices,
  Gift,
  Home,
  LayoutGrid,
  ListTodo,
  Newspaper,
  Server,
  Sword,
  Trophy,
  Tv,
  Utensils
} from "lucide-react-native";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { useThemeColors } from "../../store/theme.store";

const modules = [
  { id: "randomizer", label: "Randomizer", icon: Dices, color: "#8b5cf6", desc: "Zufällig entscheiden" },
  { id: "todos", label: "Todos", icon: ListTodo, color: "#6366f1", desc: "Lanes & Aufgaben" },
  { id: "household", label: "Haushalt", icon: Home, color: "#10b981", desc: "Routinen & Aufgaben" },
  { id: "watchlist", label: "Watchlist", icon: Tv, color: "#0ea5e9", desc: "Anime - Filme - Serien" },
  { id: "birthdays", label: "Geburtstage", icon: Gift, color: "#f43f5e", desc: "Reminder" },
  { id: "weather", label: "Wetter", icon: Cloud, color: "#06b6d4", desc: "Stündlich & UV" },
  { id: "bus", label: "Bus & Bahn", icon: Bus, color: "#6366f1", desc: "VVS Live" },
  { id: "news", label: "News", icon: Newspaper, color: "#f59e0b", desc: "Tagesschau & mehr" },
  { id: "kantine", label: "Kantine", icon: Utensils, color: "#f97316", desc: "Bosch / Uni Stuttgart" },
  { id: "server", label: "Server", icon: Server, color: "#6e6e85", desc: "Hetzner Status" },
  { id: "coc", label: "Clash of Clans", icon: Sword, color: "#f59e0b", desc: "Clan Tracker" },
  { id: "health", label: "Health", icon: Activity, color: "#f43f5e", desc: "Kalorien - Coming soon" },
  { id: "tischtennis", label: "Tischtennis", icon: Trophy, color: "#10b981", desc: "Eigenes Backend" }
];

const availableModules = ["randomizer", "todos", "household", "watchlist", "birthdays", "weather", "bus", "news"];

export function MoreScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();

  const openModule = (id: string) => {
    if (id === "randomizer") navigation?.navigate("Randomizer");
    if (id === "todos") navigation?.navigate("TodosList");
    if (id === "household") navigation?.navigate("Household");
    if (id === "watchlist") navigation?.navigate("Watchlist");
    if (id === "weather") navigation?.navigate("Weather");
    if (id === "bus") navigation?.navigate("Transit");
  };

  return (
    <Screen>
      <View style={styles.titleRow}>
        <View style={[styles.titleIcon, { backgroundColor: colors.primary }]}>
          <LayoutGrid color="#FFFFFF" size={18} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Module</Text>
      </View>

      <View style={styles.moduleGrid}>
        {modules.map((mod) => {
          const Icon = mod.icon;
          const isAvailable = availableModules.includes(mod.id);

          return (
            <Card
              key={mod.id}
              onPress={isAvailable ? () => openModule(mod.id) : undefined}
              style={[styles.moduleCard, !isAvailable && styles.moduleCardUnavailable]}
            >
              <View style={[styles.moduleIcon, { backgroundColor: `${mod.color}20` }]}>
                <Icon color={mod.color} size={20} />
              </View>
              <Text style={[styles.moduleTitle, { color: colors.text }]}>{mod.label}</Text>
              <Text style={[styles.moduleMeta, { color: colors.muted }]}>{mod.desc}</Text>
              {!isAvailable && <Text style={[styles.comingSoon, { color: colors.muted }]}>Bald verfügbar</Text>}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  comingSoon: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 8
  },
  moduleCard: {
    minHeight: 132,
    width: "48%"
  },
  moduleCardUnavailable: {
    opacity: 0.5
  },
  moduleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  moduleIcon: {
    alignItems: "center",
    borderRadius: 16,
    height: 40,
    justifyContent: "center",
    marginBottom: 2,
    width: 40
  },
  moduleMeta: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: -6
  },
  moduleTitle: {
    fontSize: 14,
    fontWeight: "800"
  },
  title: {
    fontSize: 30,
    fontWeight: "900"
  },
  titleIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 4,
    paddingTop: 8
  }
});
