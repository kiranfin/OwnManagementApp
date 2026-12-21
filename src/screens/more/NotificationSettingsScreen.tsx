import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { Activity, Bell, Cake, GraduationCap, Home, ListTodo, Tv } from "../../components/ui/icons";
import { SharedPushRow } from "../../components/household/SharedPushRow";
import { Screen } from "../../components/layout/Screen";
import { TimeWheelModal } from "../../components/todos/TimeWheelModal";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import {
  ensureNotificationPermissions,
  getNotificationPermissionStatus,
  NotificationPermissionStatus
} from "../../notifications/permissions";
import { useHousehold } from "../../hooks/useHousehold";
import { BIRTHDAY_LEAD_OPTIONS, useNotificationSettingsStore } from "../../store/notification.store";

function notificationStatusLabel(enabled: boolean, permissionStatus: NotificationPermissionStatus) {
  if (!enabled) return "Aus";
  if (permissionStatus === "denied") return "Berechtigung fehlt";
  return "Ein";
}

type ReminderTimePillProps = { disabled: boolean; onPress: () => void; time: string };

/** Tappable time of day next to a module switch, opens the time wheel. */
function ReminderTimePill({ disabled, onPress, time }: ReminderTimePillProps) {
  return (
    <Pressable
      accessibilityLabel="Erinnerungszeit ändern"
      accessibilityRole="button"
      className="h-9 min-w-16 items-center justify-center rounded-full bg-accent-soft px-3"
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
    >
      <Text tabular tone="accent" variant="labelS">
        {time}
      </Text>
    </Pressable>
  );
}

/** Lead times of the early birthday reminder, 0 turns it off. */
const leadOptions = BIRTHDAY_LEAD_OPTIONS.map((days) => ({ label: days === 0 ? "Aus" : `${days} Tage`, value: String(days) }));

export function NotificationSettingsScreen({ navigation }: { navigation: { goBack(): void; navigate(route: "HealthReminders" | "UniSettings"): void } }) {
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
  const birthdayLeadDays = useNotificationSettingsStore((state) => state.birthdayLeadDays);
  const setBirthdayLeadDays = useNotificationSettingsStore((state) => state.setBirthdayLeadDays);
  const watchlistNotificationsEnabled = useNotificationSettingsStore((state) => state.watchlistEnabled);
  const watchlistTime = useNotificationSettingsStore((state) => state.watchlistTime);
  const setWatchlistNotificationsEnabled = useNotificationSettingsStore((state) => state.setWatchlistEnabled);
  const setWatchlistTime = useNotificationSettingsStore((state) => state.setWatchlistTime);
  const inHousehold = Boolean(useHousehold().household);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionStatus>("unknown");
  const [birthdayTimeOpen, setBirthdayTimeOpen] = useState(false);
  const [watchlistTimeOpen, setWatchlistTimeOpen] = useState(false);

  useEffect(() => {
    getNotificationPermissionStatus().then(setPermissionStatus);
  }, []);

  const requestNotificationAccess = async () => {
    const granted = await ensureNotificationPermissions();
    setPermissionStatus(granted ? "granted" : "denied");

    if (!granted) {
      showAlert(
        "Benachrichtigungen sind deaktiviert",
        "Bitte erlaube Benachrichtigungen in den Systemeinstellungen, damit Erinnerungen geplant werden können.",
        undefined,
        { tone: "info" }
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

  const toggleWatchlistNotifications = async (enabled: boolean) => {
    if (!enabled) {
      setWatchlistNotificationsEnabled(false);
      return;
    }

    if (await requestNotificationAccess()) {
      setNotificationsEnabled(true);
      setWatchlistNotificationsEnabled(true);
    }
  };

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle="Todos, Haushalt, Geburtstage, Watchlist, Health und Uni" title="Benachrichtigungen" />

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
                <ReminderTimePill disabled={!notificationsEnabled} onPress={() => setBirthdayTimeOpen(true)} time={birthdayTime} />
                <Switch accessibilityLabel="Geburtstage" disabled={!notificationsEnabled} onChange={toggleBirthdayNotifications} value={notificationsEnabled && birthdaysNotificationsEnabled} />
              </View>
            }
            subtitle="Am Tag selbst und vorher"
            title="Geburtstage"
          />
          <ListRow
            dimmed={!notificationsEnabled}
            icon={Tv}
            right={
              <View className="flex-row items-center gap-3">
                <ReminderTimePill disabled={!notificationsEnabled} onPress={() => setWatchlistTimeOpen(true)} time={watchlistTime} />
                <Switch accessibilityLabel="Watchlist" disabled={!notificationsEnabled} onChange={toggleWatchlistNotifications} value={notificationsEnabled && watchlistNotificationsEnabled} />
              </View>
            }
            subtitle="Neue Folgen und Starts"
            title="Watchlist"
          />
          <ListRow chevron dimmed={!notificationsEnabled} icon={Activity} onPress={() => navigation.navigate("HealthReminders")} subtitle="Wasser und Mahlzeiten" title="Health" />
          <ListRow chevron dimmed={!notificationsEnabled} icon={GraduationCap} onPress={() => navigation.navigate("UniSettings")} subtitle="Abgaben, Erinnerung und Sync" title="Uni" />
          {inHousehold ? <SharedPushRow requestAccess={requestNotificationAccess} /> : null}
        </ListGroup>
      </View>

      <View className={`gap-2 ${notificationsEnabled && birthdaysNotificationsEnabled ? "" : "opacity-40"}`}>
        <Text className="px-1" variant="h5">
          Geburtstage vorher erinnern
        </Text>
        <Segmented onChange={(value) => setBirthdayLeadDays(Number(value))} options={leadOptions} value={String(birthdayLeadDays)} />
        <Text className="px-1" tone="muted" variant="bodyS">
          Gilt für alle, bei denen nichts Eigenes eingestellt ist.
        </Text>
      </View>

      <TimeWheelModal
        onClose={() => setBirthdayTimeOpen(false)}
        onConfirm={setBirthdayTime}
        title="Erinnerungszeit"
        value={birthdayTime}
        visible={birthdayTimeOpen}
      />
      <TimeWheelModal
        onClose={() => setWatchlistTimeOpen(false)}
        onConfirm={setWatchlistTime}
        title="Erinnerungszeit"
        value={watchlistTime}
        visible={watchlistTimeOpen}
      />
    </Screen>
  );
}
