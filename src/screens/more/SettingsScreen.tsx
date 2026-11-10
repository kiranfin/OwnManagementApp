import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Bell, CalendarSync, Check, ChevronRight, Database, LogOut, Moon, Palette, Shield, Sun, UserRound } from "../../components/ui/icons";
import { calendarSyncSupported, requestCalendarAccess } from "../../calendar/deviceCalendar";
import { BackendSwitcher } from "../../components/dev/BackendSwitcher";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { SectionTitle } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { getApiUrl, useBackendStore } from "../../store/backend.store";
import { useCalendarSettingsStore } from "../../store/calendar.store";
import { useNotificationSettingsStore } from "../../store/notification.store";
import { useThemeColors, useThemeStore } from "../../store/theme.store";
import { accentColors } from "../../theme/colors";

function notificationSummary(enabled: boolean, todosEnabled: boolean, householdEnabled: boolean) {
  if (!enabled) return "Aus";
  if (todosEnabled && householdEnabled) return "Todos & Haushalt";
  if (todosEnabled) return "Nur Todos";
  if (householdEnabled) return "Nur Haushalt";
  return "Keine Module";
}

export function SettingsScreen({ navigation }: { navigation?: any }) {
  const logout = useAuthStore((state) => state.logout);
  const savedAccounts = useAuthStore((state) => state.savedAccounts);
  const showLogin = useAuthStore((state) => state.showLogin);
  const user = useAuthStore((state) => state.user);
  const accent = useThemeStore((state) => state.accent);
  const mode = useThemeStore((state) => state.mode);
  const setAccent = useThemeStore((state) => state.setAccent);
  const setMode = useThemeStore((state) => state.setMode);
  const notificationsEnabled = useNotificationSettingsStore((state) => state.enabled);
  const householdNotificationsEnabled = useNotificationSettingsStore((state) => state.householdEnabled);
  const todosNotificationsEnabled = useNotificationSettingsStore((state) => state.todosEnabled);
  const calendarSyncEnabled = useCalendarSettingsStore((state) => state.syncEnabled);
  const setCalendarSyncEnabled = useCalendarSettingsStore((state) => state.setSyncEnabled);
  const colors = useThemeColors();
  useBackendStore(); // re-render when the backend target or URL changes

  const toggleCalendarSync = async (enabled: boolean) => {
    if (!enabled) {
      setCalendarSyncEnabled(false);
      return;
    }

    if (await requestCalendarAccess()) {
      setCalendarSyncEnabled(true);
      return;
    }

    Alert.alert("Kalenderzugriff fehlt", "Bitte erlaube den Zugriff auf den Kalender in den Systemeinstellungen, damit Todos synchronisiert werden können.");
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={[styles.headerIcon, { backgroundColor: accent }]}>
          <Palette color="#FFFFFF" size={18} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      </View>

      <View style={styles.sectionBlock}>
        <SectionTitle>Erscheinungsbild</SectionTitle>
        <Card style={styles.modeCard}>
          {(["light", "dark"] as const).map((item) => {
            const selected = mode === item;
            const Icon = item === "light" ? Sun : Moon;

            return (
              <Pressable key={item} onPress={() => setMode(item)} style={[styles.modeOption, selected && { backgroundColor: `${accent}16` }]}>
                <Icon color={selected ? accent : colors.muted} size={22} />
                <Text style={[styles.modeText, { color: selected ? accent : colors.muted }]}>{item === "light" ? "Hell" : "Dunkel"}</Text>
                {selected ? <View style={[styles.modeDot, { backgroundColor: accent }]} /> : null}
              </Pressable>
            );
          })}
        </Card>
      </View>

      <View style={styles.sectionBlock}>
        <SectionTitle>Akzentfarbe</SectionTitle>
        <Card>
          <View style={styles.swatches}>
            {accentColors.map((item) => (
              <Pressable key={item} onPress={() => setAccent(item)} style={[styles.swatch, { backgroundColor: item }]}>
                {accent === item ? <Check color="#FFFFFF" size={18} strokeWidth={3} /> : null}
              </Pressable>
            ))}
          </View>
        </Card>
      </View>

      <View style={styles.sectionBlock}>
        <SectionTitle>App</SectionTitle>
        <Card style={styles.settingsList}>
          <Pressable onPress={() => navigation?.navigate("NotificationSettings")} style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}>
            <Bell color={colors.muted} size={18} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Benachrichtigungen</Text>
            <Text numberOfLines={1} style={[styles.settingValue, { color: colors.muted }]}>
              {notificationSummary(notificationsEnabled, todosNotificationsEnabled, householdNotificationsEnabled)}
            </Text>
            <ChevronRight color={colors.muted} size={18} />
          </Pressable>
          {calendarSyncSupported ? (
            <View style={styles.settingRow}>
              <CalendarSync color={colors.muted} size={18} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Kalender-Sync</Text>
              <Text numberOfLines={1} style={[styles.settingValue, { color: colors.muted }]}>
                {calendarSyncEnabled ? "Samsung / Android" : "Aus"}
              </Text>
              <Switch
                onValueChange={toggleCalendarSync}
                thumbColor="#FFFFFF"
                trackColor={{ false: colors.border, true: colors.primary }}
                value={calendarSyncEnabled}
              />
            </View>
          ) : null}
          <View style={styles.settingRow}>
            <Shield color={colors.muted} size={18} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Session</Text>
            <Text style={[styles.settingValue, { color: colors.muted }]}>Refresh aktiv</Text>
          </View>
          <View style={styles.settingRow}>
            <Database color={colors.muted} size={18} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>API</Text>
            <Text numberOfLines={1} style={[styles.settingValue, { color: colors.muted }]}>
              {getApiUrl()}
            </Text>
          </View>
        </Card>
      </View>

      <BackendSwitcher />

      <View style={styles.sectionBlock}>
        <SectionTitle>Konto</SectionTitle>
        <Card style={styles.accountCard}>
          <View style={styles.accountRow}>
            <View style={[styles.accountIcon, { backgroundColor: colors.accentSoft }]}>
              <UserRound color={colors.primary} size={18} />
            </View>
            <View style={styles.accountText}>
              <Text style={[styles.accountName, { color: colors.text }]}>{user?.displayName ?? "DailyHub User"}</Text>
              <Text numberOfLines={1} style={[styles.accountMail, { color: colors.muted }]}>
                {user?.email ?? "Nicht angemeldet"}
              </Text>
            </View>
          </View>
          <Pressable onPress={showLogin} style={({ pressed }) => [styles.accountActionRow, pressed && styles.pressed]}>
            <UserRound color={colors.muted} size={18} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Account wechseln</Text>
            <Text numberOfLines={1} style={[styles.settingValue, { color: colors.muted }]}>
              {savedAccounts.length}
            </Text>
            <ChevronRight color={colors.muted} size={18} />
          </Pressable>
          <Pressable onPress={logout} style={({ pressed }) => [styles.logoutButton, { backgroundColor: `${colors.danger}12` }, pressed && styles.pressed]}>
            <LogOut color={colors.danger} size={16} />
            <Text style={[styles.logoutText, { color: colors.danger }]}>Ausloggen</Text>
          </Pressable>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  accountCard: {
    gap: 14
  },
  accountActionRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 42
  },
  accountIcon: {
    alignItems: "center",
    borderRadius: 13,
    height: 38,
    justifyContent: "center",
    width: 38
  },
  accountMail: {
    fontSize: 13,
    fontWeight: "700"
  },
  accountName: {
    fontSize: 15,
    fontWeight: "900"
  },
  accountRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12
  },
  accountText: {
    flex: 1,
    gap: 2
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 4,
    paddingTop: 8
  },
  headerIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  logoutButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 12,
    flexDirection: "row",
    gap: 8,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 9
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "900"
  },
  modeCard: {
    flexDirection: "row",
    gap: 0,
    padding: 0
  },
  modeDot: {
    borderRadius: 4,
    height: 7,
    width: 7
  },
  modeOption: {
    alignItems: "center",
    flex: 1,
    gap: 8,
    paddingVertical: 18
  },
  modeText: {
    fontSize: 14,
    fontWeight: "900"
  },
  pressed: {
    opacity: 0.72
  },
  sectionBlock: {
    gap: 12
  },
  settingLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "800"
  },
  settingRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 42
  },
  settingsList: {
    gap: 8
  },
  settingValue: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "700",
    maxWidth: 170,
    textAlign: "right"
  },
  swatch: {
    alignItems: "center",
    borderRadius: 16,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  swatches: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  title: {
    fontSize: 30,
    fontWeight: "900"
  }
});
