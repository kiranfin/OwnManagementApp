import { useEffect, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Bell, Cake, Home, ListTodo } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { TimeWheelModal } from "../../components/todos/TimeWheelModal";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import {
  ensureNotificationPermissions,
  getNotificationPermissionStatus,
  NotificationPermissionStatus
} from "../../notifications/permissions";
import { useNotificationSettingsStore } from "../../store/notification.store";

function notificationStatusLabel(enabled: boolean, permissionStatus: NotificationPermissionStatus) {
  if (!enabled) return "Aus";
  if (permissionStatus === "denied") return "Berechtigung fehlt";
  return "Ein";
}

export function NotificationSettingsScreen({ navigation }: { navigation: { goBack(): void } }) {
  const notificationsEnabled = useNotificationSettingsStore((state) => state.enabled);
  const householdNotificationsEnabled = useNotificationSettingsStore((state) => state.householdEnabled);
  const todosNotificationsEnabled = useNotificationSettingsStore((state) => state.todosEnabled);
  const setNotificationsEnabled = useNotificationSettingsStore((state) => state.setEnabled);
  const setHouseholdNotificationsEnabled = useNotificationSettingsStore((state) => state.setHouseholdEnabled);
  const setTodosNotificationsEnabled = useNotificationSettingsStore((state) => state.setTodosEnabled);
  const birthdaysNotificationsEnabled = useNotificationSettingsStore((state) => state.birthdaysEnabled);
  const birthdayTime = useNotificationSettingsStore((state) => state.birthdayTime);
  const setBirthdaysNotificationsEnabled = useNotificationSettingsStore((state) => state.setBirthdaysEnabled);
  const setBirthdayTime = useNotificationSettingsStore((state) => state.setBirthdayTime);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionStatus>("unknown");
  const [birthdayTimeOpen, setBirthdayTimeOpen] = useState(false);

  useEffect(() => {
    getNotificationPermissionStatus().then(setPermissionStatus);
  }, []);

  const requestNotificationAccess = async () => {
    const granted = await ensureNotificationPermissions();
    setPermissionStatus(granted ? "granted" : "denied");

    if (!granted) {
      Alert.alert(
        "Benachrichtigungen sind deaktiviert",
        "Bitte erlaube Benachrichtigungen in den Systemeinstellungen, damit Erinnerungen geplant werden können."
      );
    }

    return granted;
  };

  const toggleNotifications = async (enabled: boolean) => {
    if (!enabled) {
      setNotificationsEnabled(false);
      return;
    }

    if (await requestNotificationAccess()) {
      setNotificationsEnabled(true);
    }
  };

  const toggleTodoNotifications = async (enabled: boolean) => {
    if (!enabled) {
      setTodosNotificationsEnabled(false);
      return;
    }

    if (await requestNotificationAccess()) {
      setNotificationsEnabled(true);
      setTodosNotificationsEnabled(true);
    }
  };

  const toggleHouseholdNotifications = async (enabled: boolean) => {
    if (!enabled) {
      setHouseholdNotificationsEnabled(false);
      return;
    }

    if (await requestNotificationAccess()) {
      setNotificationsEnabled(true);
      setHouseholdNotificationsEnabled(true);
    }
  };

  const toggleBirthdayNotifications = async (enabled: boolean) => {
    if (!enabled) {
      setBirthdaysNotificationsEnabled(false);
      return;
    }

    if (await requestNotificationAccess()) {
      setNotificationsEnabled(true);
      setBirthdaysNotificationsEnabled(true);
    }
  };

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle="Todos, Haushalt und Geburtstage" title="Benachrichtigungen" />

      <View className="gap-2">
        <Text className="px-1" variant="h5">
          Allgemein
        </Text>
        <ListGroup>
          <ListRow
            icon={Bell}
            right={<Switch accessibilityLabel="Benachrichtigungen" onChange={toggleNotifications} value={notificationsEnabled} />}
            subtitle={notificationStatusLabel(notificationsEnabled, permissionStatus)}
            title="Benachrichtigungen"
          />
        </ListGroup>
      </View>

      <View className="gap-2">
        <Text className="px-1" variant="h5">
          Module
        </Text>
        <ListGroup>
          <ListRow
            dimmed={!notificationsEnabled}
            icon={ListTodo}
            right={<Switch accessibilityLabel="Todo-Zeiten" disabled={!notificationsEnabled} onChange={toggleTodoNotifications} value={notificationsEnabled && todosNotificationsEnabled} />}
            subtitle="09:00"
            title="Todo-Zeiten"
          />
          <ListRow
            dimmed={!notificationsEnabled}
            icon={Home}
            right={<Switch accessibilityLabel="Haushalt" disabled={!notificationsEnabled} onChange={toggleHouseholdNotifications} value={notificationsEnabled && householdNotificationsEnabled} />}
            subtitle="Fällig"
            title="Haushalt"
          />
          <ListRow
            dimmed={!notificationsEnabled}
            icon={Cake}
            right={
              <View className="flex-row items-center gap-3">
                <Pressable
                  accessibilityLabel="Erinnerungszeit ändern"
                  accessibilityRole="button"
                  className="h-9 min-w-16 items-center justify-center rounded-full bg-accent-soft px-3"
                  disabled={!notificationsEnabled}
                  onPress={() => setBirthdayTimeOpen(true)}
                >
                  <Text tabular tone="accent" variant="labelS">
                    {birthdayTime}
                  </Text>
                </Pressable>
                <Switch accessibilityLabel="Geburtstage" disabled={!notificationsEnabled} onChange={toggleBirthdayNotifications} value={notificationsEnabled && birthdaysNotificationsEnabled} />
              </View>
            }
            subtitle="Erinnerung am Tag selbst"
            title="Geburtstage"
          />
        </ListGroup>
      </View>

      <TimeWheelModal
        onClose={() => setBirthdayTimeOpen(false)}
        onConfirm={setBirthdayTime}
        title="Erinnerungszeit"
        value={birthdayTime}
        visible={birthdayTimeOpen}
      />
    </Screen>
  );
}
