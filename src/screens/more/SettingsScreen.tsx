import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { calendarSyncSupported, requestCalendarAccess } from "../../calendar/deviceCalendar";
import { BackendSwitcher } from "../../components/dev/BackendSwitcher";
import { Screen } from "../../components/layout/Screen";
import { HouseholdSettings } from "../../components/household/HouseholdSettings";
import { AccentPicker } from "../../components/settings/AccentPicker";
import { IgnoredEventsSheet } from "../../components/settings/IgnoredEventsSheet";
import { ProfileCard } from "../../components/settings/ProfileCard";
import { ProfileSheet } from "../../components/settings/ProfileSheet";
import { Bell, CalendarArrowDown, CalendarSync, Database, EyeOff, LogOut, Moon, Sun, UserRound } from "../../components/ui/icons";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import { useAuthStore } from "../../store/auth.store";
import { getApiUrl, useBackendStore } from "../../store/backend.store";
import { useCalendarSettingsStore } from "../../store/calendar.store";
import { useIgnoredEventsStore } from "../../store/ignoredEvents.store";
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

const modeOptions = [
  { icon: Sun, label: "Hell", value: "light" },
  { icon: Moon, label: "Dunkel", value: "dark" }
] as const;

export function SettingsScreen({ navigation }: { navigation: SettingsNavigation }) {
  const [editingProfile, setEditingProfile] = useState(false);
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
  const ignoredEventCount = useIgnoredEventsStore((state) => state.ignored.length);
  const [showingIgnored, setShowingIgnored] = useState(false);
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

    showAlert("Kalenderzugriff fehlt", "Bitte erlaube den Zugriff auf den Kalender in den Systemeinstellungen, damit Todos synchronisiert werden können.", undefined, { tone: "info" });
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

    showAlert("Kalenderzugriff fehlt", "Bitte erlaube den Zugriff auf den Kalender in den Systemeinstellungen, damit Termine als Todos angezeigt werden können.", undefined, { tone: "info" });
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
          {calendarSyncSupported && ignoredEventCount > 0 ? (
            <ListRow chevron icon={EyeOff} onPress={() => setShowingIgnored(true)} title="Ignorierte Termine" value={`${ignoredEventCount}`} />
          ) : null}
          <ListRow icon={Database} title="API" value={getApiUrl()} />
        </ListGroup>
      </View>

      <HouseholdSettings onEnterCode={() => navigation.navigate("JoinHousehold")} />

      <BackendSwitcher />

      <View className="gap-2">
        <Text className="px-1" variant="h5">
          Konto
        </Text>
        <ListGroup>
          {user ? <ProfileCard onPress={() => setEditingProfile(true)} user={user} /> : null}
          <ListRow chevron icon={UserRound} onPress={showLogin} title="Account wechseln" value={`${savedAccounts.length}`} />
          <ListRow destructive icon={LogOut} onPress={logout} title="Abmelden" />
        </ListGroup>
      </View>

      {showingIgnored ? <IgnoredEventsSheet onClose={() => setShowingIgnored(false)} /> : null}
      <ProfileSheet onClose={() => setEditingProfile(false)} visible={editingProfile} />
    </Screen>
  );
}
