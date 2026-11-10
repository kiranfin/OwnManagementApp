import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Bell, Cake, Home, ListTodo } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
import { TimeWheelModal } from "../../components/todos/TimeWheelModal";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Card } from "../../components/ui/Card";
import { SectionTitle } from "../../components/ui/Typography";
import {
  ensureNotificationPermissions,
  getNotificationPermissionStatus,
  NotificationPermissionStatus
} from "../../notifications/permissions";
import { useNotificationSettingsStore } from "../../store/notification.store";
import { useThemeColors } from "../../store/theme.store";

function notificationStatusLabel(enabled: boolean, permissionStatus: NotificationPermissionStatus) {
  if (!enabled) return "Aus";
  if (permissionStatus === "denied") return "Berechtigung fehlt";
  return "Ein";
}

export function NotificationSettingsScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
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
      <ScreenHeader onBack={() => navigation?.goBack()} subtitle="Todos, Haushalt und Geburtstage" title="Benachrichtigungen" />

      <View style={styles.sectionBlock}>
        <SectionTitle>Allgemein</SectionTitle>
        <Card style={styles.settingsList}>
          <View style={styles.settingRow}>
            <Bell color={colors.muted} size={18} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Benachrichtigungen</Text>
            <Text style={[styles.settingValue, { color: permissionStatus === "denied" && notificationsEnabled ? colors.danger : colors.muted }]}>
              {notificationStatusLabel(notificationsEnabled, permissionStatus)}
            </Text>
            <Switch
              onValueChange={toggleNotifications}
              thumbColor="#FFFFFF"
              trackColor={{ false: colors.border, true: colors.primary }}
              value={notificationsEnabled}
            />
          </View>
        </Card>
      </View>

      <View style={styles.sectionBlock}>
        <SectionTitle>Module</SectionTitle>
        <Card style={styles.settingsList}>
          <View style={[styles.settingRow, !notificationsEnabled && styles.disabledRow]}>
            <ListTodo color={colors.muted} size={18} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Todo-Zeiten</Text>
            <Text style={[styles.settingValue, { color: colors.muted }]}>09:00</Text>
            <Switch
              disabled={!notificationsEnabled}
              onValueChange={toggleTodoNotifications}
              thumbColor="#FFFFFF"
              trackColor={{ false: colors.border, true: colors.primary }}
              value={notificationsEnabled && todosNotificationsEnabled}
            />
          </View>
          <View style={[styles.settingRow, !notificationsEnabled && styles.disabledRow]}>
            <Home color={colors.muted} size={18} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Haushalt</Text>
            <Text style={[styles.settingValue, { color: colors.muted }]}>Fällig</Text>
            <Switch
              disabled={!notificationsEnabled}
              onValueChange={toggleHouseholdNotifications}
              thumbColor="#FFFFFF"
              trackColor={{ false: colors.border, true: colors.primary }}
              value={notificationsEnabled && householdNotificationsEnabled}
            />
          </View>
          <View style={[styles.settingRow, !notificationsEnabled && styles.disabledRow]}>
            <Cake color={colors.muted} size={18} />
            <View style={styles.settingText}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Geburtstage</Text>
              <Text style={[styles.settingHint, { color: colors.muted }]}>Erinnerung am Tag selbst</Text>
            </View>
            <Pressable
              accessibilityLabel="Erinnerungszeit ändern"
              accessibilityRole="button"
              disabled={!notificationsEnabled}
              onPress={() => setBirthdayTimeOpen(true)}
              style={[styles.timeButton, { backgroundColor: colors.accentSoft }]}
            >
              <Text style={[styles.timeText, { color: colors.accentText }]}>{birthdayTime}</Text>
            </Pressable>
            <Switch
              disabled={!notificationsEnabled}
              onValueChange={toggleBirthdayNotifications}
              thumbColor="#FFFFFF"
              trackColor={{ false: colors.border, true: colors.primary }}
              value={notificationsEnabled && birthdaysNotificationsEnabled}
            />
          </View>
        </Card>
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

const styles = StyleSheet.create({
  disabledRow: {
    opacity: 0.48
  },
  sectionBlock: {
    gap: 12
  },
  settingLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600"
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
  settingHint: {
    fontSize: 12,
    fontWeight: "500"
  },
  settingText: {
    flex: 1,
    gap: 1
  },
  timeButton: {
    alignItems: "center",
    borderRadius: 999,
    height: 36,
    justifyContent: "center",
    minWidth: 60,
    paddingHorizontal: 12
  },
  timeText: {
    fontSize: 14,
    fontWeight: "600"
  },
  settingValue: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "700",
    maxWidth: 130,
    textAlign: "right"
  }
});
