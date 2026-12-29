import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { calendarSyncSupported, requestCalendarAccess } from "../../calendar/deviceCalendar";
import { BackendSwitcher } from "../../components/dev/BackendSwitcher";
import { Screen } from "../../components/layout/Screen";
import { HouseholdSettings } from "../../components/household/HouseholdSettings";
import { AccountGroup } from "../../components/settings/AccountGroup";
import { AppearanceGroup } from "../../components/settings/AppearanceGroup";
import { IgnoredEventsSheet } from "../../components/settings/IgnoredEventsSheet";
import { Bell, CalendarArrowDown, CalendarSync, Database, EyeOff } from "../../components/ui/icons";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import { getApiUrl, serverChoiceEnabled, useBackendStore } from "../../store/backend.store";
import { useCalendarSettingsStore } from "../../store/calendar.store";
import { useIgnoredEventsStore } from "../../store/ignoredEvents.store";
import { useNotificationSettingsStore } from "../../store/notification.store";

type SettingsNavigation = { navigate(route: string): void };

function notificationSummary(enabled: boolean, todosEnabled: boolean, householdEnabled: boolean) {
  if (!enabled) return "Aus";
  if (todosEnabled && householdEnabled) return "Todos, Haushalt";
  if (todosEnabled) return "Nur Todos";
  if (householdEnabled) return "Nur Haushalt";
  return "Keine Module";
}

/** The widget screen (log, redraw, dev preview) needs the Android widget module. */

export function SettingsScreen({ navigation }: { navigation: SettingsNavigation }) {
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
        <AppearanceGroup />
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
          <ListRow
            chevron={serverChoiceEnabled}
            icon={Database}
            onPress={serverChoiceEnabled ? () => useBackendStore.getState().setEditingServer(true) : undefined}
            title="API"
            value={getApiUrl()}
          />
        </ListGroup>
      </View>

      <HouseholdSettings onEnterCode={() => navigation.navigate("JoinHousehold")} />

      <BackendSwitcher />

      <View className="gap-2">
        <Text className="px-1" variant="h5">
          Konto
        </Text>
        <AccountGroup />
      </View>

      {showingIgnored ? <IgnoredEventsSheet onClose={() => setShowingIgnored(false)} /> : null}
    </Screen>
  );
}
