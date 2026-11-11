import { ReactNode } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Bell, CalendarArrowDown, CalendarSync, Check, ChevronRight, Database, LogOut, LucideIcon, Moon, Shield, Sun, UserRound } from "../../components/ui/icons";
import { calendarSyncSupported, requestCalendarAccess } from "../../calendar/deviceCalendar";
import { BackendSwitcher } from "../../components/dev/BackendSwitcher";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StatusTone, statusToneColors } from "../../components/ui/StatusPill";
import { SectionTitle } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { getApiUrl, useBackendStore } from "../../store/backend.store";
import { useCalendarSettingsStore } from "../../store/calendar.store";
import { useNotificationSettingsStore } from "../../store/notification.store";
import { useThemeColors, useThemeStore } from "../../store/theme.store";
import { accentColors } from "../../theme/colors";
import { radius, spacing, typography } from "../../theme/tokens";

function notificationSummary(enabled: boolean, todosEnabled: boolean, householdEnabled: boolean) {
  if (!enabled) return "Aus";
  if (todosEnabled && householdEnabled) return "Todos, Haushalt";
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
  const calendarImportEnabled = useCalendarSettingsStore((state) => state.importEnabled);
  const setCalendarImportEnabled = useCalendarSettingsStore((state) => state.setImportEnabled);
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
      <ScreenHeader subtitle="App und Konto" title="Einstellungen" />

      <Card style={styles.accountCard}>
        <View style={styles.accountRow}>
          <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
            <UserRound color={colors.accentText} size={22} />
          </View>
          <View style={styles.accountText}>
            <Text numberOfLines={1} style={[styles.accountName, { color: colors.text }]}>
              {user?.displayName ?? "DailyHub User"}
            </Text>
            <Text numberOfLines={1} style={[styles.accountMail, { color: colors.muted }]}>
              {user?.email ?? "Nicht angemeldet"}
            </Text>
          </View>
        </View>
      </Card>

      <View style={styles.sectionBlock}>
        <SectionTitle>Darstellung</SectionTitle>
        <Card style={styles.appearanceCard}>
          <View style={[styles.segmented, { backgroundColor: colors.input }]}>
            {(["light", "dark"] as const).map((item) => {
              const selected = mode === item;
              const Icon = item === "light" ? Sun : Moon;

              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  key={item}
                  onPress={() => setMode(item)}
                  style={[styles.segment, selected && [styles.segmentActive, { backgroundColor: colors.card }]]}
                >
                  <Icon color={selected ? colors.text : colors.muted} size={16} />
                  <Text style={[styles.segmentText, { color: selected ? colors.text : colors.muted }]}>{item === "light" ? "Hell" : "Dunkel"}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.accentBlock}>
            <Text style={[styles.fieldLabel, { color: colors.textSoft }]}>Akzentfarbe</Text>
            <View style={styles.swatches}>
              {accentColors.map((item) => {
                const selected = accent === item;

                return (
                  <Pressable
                    accessibilityLabel={`Akzentfarbe ${item}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={item}
                    onPress={() => setAccent(item)}
                    style={[styles.swatchRing, selected && { borderColor: item }]}
                  >
                    <View style={[styles.swatch, { backgroundColor: item }]}>{selected ? <Check color="#FFFFFF" size={16} strokeWidth={3} /> : null}</View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Card>
      </View>

      <View style={styles.sectionBlock}>
        <SectionTitle>App</SectionTitle>
        <Card style={styles.list}>
          <SettingRow
            icon={Bell}
            iconTone="warning"
            label="Benachrichtigungen"
            onPress={() => navigation?.navigate("NotificationSettings")}
            value={notificationSummary(notificationsEnabled, todosNotificationsEnabled, householdNotificationsEnabled)}
          />
          {calendarSyncSupported ? (
            <>
              <SettingRow
                icon={CalendarSync}
                iconTone="accent"
                label="Todos in Kalender"
                right={
                  <Switch
                    onValueChange={toggleCalendarSync}
                    thumbColor="#FFFFFF"
                    trackColor={{ false: colors.border, true: colors.primary }}
                    value={calendarSyncEnabled}
                  />
                }
                value={calendarSyncEnabled ? "Samsung / Android" : "Aus"}
              />
              <SettingRow
                icon={CalendarArrowDown}
                iconTone="accent"
                label="Kalender in Todos"
                right={
                  <Switch
                    onValueChange={toggleCalendarImport}
                    thumbColor="#FFFFFF"
                    trackColor={{ false: colors.border, true: colors.primary }}
                    value={calendarImportEnabled}
                  />
                }
                value={calendarImportEnabled ? "Samsung / Android" : "Aus"}
              />
            </>
          ) : null}
          <SettingRow icon={Shield} label="Session" value="Refresh aktiv" />
          <SettingRow icon={Database} label="API" last value={getApiUrl()} />
        </Card>
      </View>

      <BackendSwitcher />

      <View style={styles.sectionBlock}>
        <SectionTitle>Konto</SectionTitle>
        <Card style={styles.list}>
          <SettingRow icon={UserRound} label="Account wechseln" onPress={showLogin} value={`${savedAccounts.length}`} />
          <SettingRow danger icon={LogOut} label="Abmelden" last onPress={logout} />
        </Card>
      </View>
    </Screen>
  );
}

function SettingRow({
  danger,
  icon: Icon,
  iconTone = "neutral",
  label,
  last,
  onPress,
  right,
  value
}: {
  danger?: boolean;
  icon: LucideIcon;
  iconTone?: StatusTone;
  label: string;
  last?: boolean;
  onPress?: () => void;
  right?: ReactNode;
  value?: string;
}) {
  const colors = useThemeColors();
  const tone = statusToneColors(danger ? "danger" : iconTone, colors);
  const iconColor = danger || iconTone !== "neutral" ? tone.text : colors.textSoft;

  const content = (
    <>
      <View style={[styles.rowIcon, { backgroundColor: tone.background }]}>
        <Icon color={iconColor} size={16} />
      </View>
      <Text numberOfLines={1} style={[styles.rowLabel, { color: danger ? colors.dangerText : colors.text }, danger && styles.rowLabelDanger]}>
        {label}
      </Text>
      {value ? (
        <Text numberOfLines={1} style={[styles.rowValue, { color: colors.muted }]}>
          {value}
        </Text>
      ) : null}
      {right ?? (onPress && !danger ? <ChevronRight color={colors.muted} size={18} /> : null)}
    </>
  );

  const rowStyle = [styles.row, !last && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }];

  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [rowStyle, pressed && styles.pressed]}>
        {content}
      </Pressable>
    );
  }

  return <View style={rowStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  accentBlock: {
    gap: 10
  },
  accountCard: {
    padding: 14
  },
  accountMail: {
    ...typography.meta
  },
  accountName: {
    fontSize: 16,
    fontWeight: "600"
  },
  accountRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  accountText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  appearanceCard: {
    gap: spacing.lg,
    padding: 14
  },
  avatar: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600"
  },
  list: {
    gap: 0,
    paddingHorizontal: 14,
    paddingVertical: 0
  },
  pressed: {
    opacity: 0.7
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 54
  },
  rowIcon: {
    alignItems: "center",
    borderRadius: 10,
    height: 30,
    justifyContent: "center",
    width: 30
  },
  rowLabel: {
    ...typography.body,
    flex: 1
  },
  rowLabelDanger: {
    fontWeight: "600"
  },
  rowValue: {
    ...typography.meta,
    flexShrink: 1,
    maxWidth: "45%"
  },
  sectionBlock: {
    gap: spacing.sm
  },
  segment: {
    alignItems: "center",
    borderRadius: 9,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    height: 40,
    justifyContent: "center"
  },
  segmentActive: {
    elevation: 1,
    shadowColor: "#12141F",
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.08,
    shadowRadius: 3
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "600"
  },
  segmented: {
    borderRadius: radius.sm,
    flexDirection: "row",
    gap: 4,
    padding: 4
  },
  swatch: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  swatchRing: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: radius.full,
    borderWidth: 2,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  swatches: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm
  }
});
