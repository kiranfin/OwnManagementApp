import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { ArrowLeft, Bell, Home, ListTodo } from "../../components/ui/icons";
import { Screen } from "../../components/layout/Screen";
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
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionStatus>("unknown");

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

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={() => navigation?.goBack()} style={[styles.backButton, { backgroundColor: colors.input }]}>
          <ArrowLeft color={colors.text} size={19} />
        </Pressable>
        <View style={[styles.headerIcon, { backgroundColor: colors.primary }]}>
          <Bell color="#FFFFFF" size={18} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Notifications</Text>
      </View>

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
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  disabledRow: {
    opacity: 0.48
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
    maxWidth: 130,
    textAlign: "right"
  },
  title: {
    flexShrink: 1,
    fontSize: 30,
    fontWeight: "900"
  }
});
