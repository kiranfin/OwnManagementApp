import { useState } from "react";
import { Alert, Platform, View } from "react-native";
import { calendarSyncSupported, requestCalendarAccess } from "../../calendar/deviceCalendar";
import { BackendSwitcher } from "../../components/dev/BackendSwitcher";
import { Screen } from "../../components/layout/Screen";
import { DisplayNameSheet } from "../../components/household/DisplayNameSheet";
import { HouseholdSettings } from "../../components/household/HouseholdSettings";
import { AccentPicker } from "../../components/settings/AccentPicker";
import { Bell, CalendarArrowDown, CalendarSync, Database, LayoutGrid, LogOut, Moon, Sun, UserRound } from "../../components/ui/icons";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import { useAuthStore } from "../../store/auth.store";
import { getApiUrl, useBackendStore } from "../../store/backend.store";
import { useCalendarSettingsStore } from "../../store/calendar.store";
import { useNotificationSettingsStore } from "../../store/notification.store";
import { useThemeStore } from "../../store/theme.store";

type SettingsNavigation = { navigate(route: string): void };

function notificationSummary(enabled: boolean, todosEnabled: boolean, householdEnabled: boolean) {
  if (!enabled) return "Aus";
  if (todosEnabled && householdEnabled) return "Todos, Haushalt";
  if (todosEnabled) return "Nur Todos";
  if (householdEnabled) return "Nur Haushalt";
  return "Keine Module";
}

/** The widget screen (log, redraw, dev preview) needs the Android widget module. */
const showWidgets = Platform.OS === "android";

const modeOptions = [
  { icon: Sun, label: "Hell", value: "light" },
  { icon: Moon, label: "Dunkel", value: "dark" }
] as const;

export function SettingsScreen({ navigation }: { navigation: SettingsNavigation }) {
  const [editingName, setEditingName] = useState(false);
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
  const calendarImportEnabled = useCalendarSettingsStore((state) => state.importEnabled);
  const setCalendarImportEnabled = useCalendarSettingsStore((state) => state.setImportEnabled);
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

  const toggleCalendarImport = async (enabled: boolean) => {
    if (!enabled) {
      setCalendarImportEnabled(false);
      return;
    }

    if (await requestCalendarAccess()) {
      setCalendarImportEnabled(true);
      return;
    }

    Alert.alert("Kalenderzugriff fehlt", "Bitte erlaube den Zugriff auf den Kalender in den Systemeinstellungen, damit Termine als Todos angezeigt werden können.");
  };

  return (
    <Screen>
      <ScreenHeader title="Einstellungen" />

      <View className="gap-2">
        <Text className="px-1" variant="h5">
          Darstellung
        </Text>
        <ListGroup>
          <View className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <Text className="flex-1" variant="body">
              Modus
            </Text>
            <View className="w-[200px]">
              <Segmented onChange={setMode} options={[...modeOptions]} value={mode} />
            </View>
          </View>
          <AccentPicker mode={mode} onChange={setAccent} value={accent} />
        </ListGroup>
      </View>

      <View className="gap-2">
        <Text className="px-1" variant="h5">
          App
        </Text>
        <ListGroup>
          <ListRow
            chevron
            icon={Bell}
            onPress={() => navigation.navigate("NotificationSettings")}
            subtitle={notificationSummary(notificationsEnabled, todosNotificationsEnabled, householdNotificationsEnabled)}
            title="Benachrichtigungen"
          />
          {calendarSyncSupported ? (
            <ListRow
              icon={CalendarSync}
              right={<Switch accessibilityLabel="Todos in Kalender" onChange={toggleCalendarSync} value={calendarSyncEnabled} />}
              subtitle={calendarSyncEnabled ? "Samsung / Android" : "Aus"}
              title="Todos in Kalender"
            />
          ) : null}
          {calendarSyncSupported ? (
            <ListRow
              icon={CalendarArrowDown}
              right={<Switch accessibilityLabel="Kalender in Todos" onChange={toggleCalendarImport} value={calendarImportEnabled} />}
              subtitle={calendarImportEnabled ? "Samsung / Android" : "Aus"}
              title="Kalender in Todos"
            />
          ) : null}
          <ListRow icon={Database} title="API" value={getApiUrl()} />
          {showWidgets ? <ListRow chevron icon={LayoutGrid} onPress={() => navigation.navigate("WidgetPreview")} subtitle="Protokoll und neu zeichnen" title="Widgets" /> : null}
        </ListGroup>
      </View>

      <HouseholdSettings onEnterCode={() => navigation.navigate("JoinHousehold")} />

      <BackendSwitcher />

      <View className="gap-2">
        <Text className="px-1" variant="h5">
          Konto
        </Text>
        <ListGroup>
          <ListRow
            chevron
            icon={UserRound}
            iconTone="blue"
            onPress={() => setEditingName(true)}
            subtitle={user?.email ?? "Nicht angemeldet"}
            title={user?.displayName ?? "Name festlegen"}
          />
          <ListRow chevron icon={UserRound} onPress={showLogin} title="Account wechseln" value={`${savedAccounts.length}`} />
          <ListRow destructive icon={LogOut} onPress={logout} title="Abmelden" />
        </ListGroup>
      </View>

      <DisplayNameSheet onClose={() => setEditingName(false)} visible={editingName} />
    </Screen>
  );
}
