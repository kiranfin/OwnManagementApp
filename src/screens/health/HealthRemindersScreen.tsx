import { useState } from "react";
import { Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { Screen } from "../../components/layout/Screen";
import { TimeWheelModal } from "../../components/todos/TimeWheelModal";
import { Droplet, Utensils } from "../../components/ui/icons";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Stepper } from "../../components/ui/Stepper";
import { Switch } from "../../components/ui/Switch";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useHealthNavigation } from "../../navigation/healthRoutes";
import { ensureNotificationPermissions } from "../../notifications/permissions";
import { HealthReminderSettings, useNotificationSettingsStore } from "../../store/notification.store";

type MealKey = "breakfast" | "dinner" | "lunch";

const MEAL_ROWS: { key: MealKey; label: string }[] = [
  { key: "breakfast", label: "Frühstück" },
  { key: "lunch", label: "Mittagessen" },
  { key: "dinner", label: "Abendessen" }
];
const MAX_INTERVAL_HOURS = 6;
const LAST_START_HOUR = 12;
const FIRST_END_HOUR = 15;
const LAST_END_HOUR = 23;

function TimePill({ onPress, time }: { onPress: () => void; time: string }) {
  return (
    <Pressable accessibilityLabel="Zeit ändern" accessibilityRole="button" className="h-9 min-w-16 items-center justify-center rounded-full bg-accent-soft px-3" hitSlop={4} onPress={onPress}>
      <Text tabular tone="accent" variant="labelS">
        {time}
      </Text>
    </Pressable>
  );
}

/** Erinnerungen: water at an interval until the goal is reached, and meals that are still empty at their time. Off by default. */
export function HealthRemindersScreen() {
  const navigation = useHealthNavigation();
  const health = useNotificationSettingsStore((state) => state.health);
  const setHealth = useNotificationSettingsStore((state) => state.setHealth);
  const setEnabled = useNotificationSettingsStore((state) => state.setEnabled);
  const [timeFor, setTimeFor] = useState<MealKey | null>(null);
  const { meals, water } = health;

  const turnOn = async (patch: Partial<HealthReminderSettings>) => {
    if (!(await ensureNotificationPermissions())) {
      showAlert("Benachrichtigungen sind deaktiviert", "Bitte erlaube Benachrichtigungen in den Systemeinstellungen, damit Erinnerungen geplant werden können.", undefined, { tone: "info" });
      return;
    }
    setEnabled(true);
    setHealth(patch);
  };

  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle="Wasser und Mahlzeiten" title="Erinnerungen" />

      <ListGroup>
        <ListRow
          icon={Droplet}
          iconTone="blue"
          right={<Switch accessibilityLabel="Wasser erinnern" onChange={(on) => (on ? void turnOn({ water: { ...water, enabled: true } }) : setHealth({ water: { ...water, enabled: false } }))} value={water.enabled} />}
          subtitle="Bis du dein Tagesziel erreicht hast"
          title="Wasser"
        />
      </ListGroup>
      {water.enabled ? (
        <View className="gap-3">
          <SectionTitle>Alle wie viele Stunden</SectionTitle>
          <Stepper accessibilityLabel="Abstand in Stunden" max={MAX_INTERVAL_HOURS} min={1} onChange={(intervalHours) => setHealth({ water: { ...water, intervalHours } })} unit="h" value={water.intervalHours} />
          <SectionTitle>Von Uhr</SectionTitle>
          <Stepper accessibilityLabel="Erste Erinnerung, Stunde" max={LAST_START_HOUR} min={5} onChange={(startHour) => setHealth({ water: { ...water, startHour } })} unit="Uhr" value={water.startHour} />
          <SectionTitle>Bis Uhr</SectionTitle>
          <Stepper accessibilityLabel="Letzte Erinnerung, Stunde" max={LAST_END_HOUR} min={FIRST_END_HOUR} onChange={(endHour) => setHealth({ water: { ...water, endHour } })} unit="Uhr" value={water.endHour} />
        </View>
      ) : null}

      <ListGroup>
        <ListRow
          icon={Utensils}
          iconTone="green"
          right={<Switch accessibilityLabel="Mahlzeiten erinnern" onChange={(on) => (on ? void turnOn({ meals: { ...meals, enabled: true } }) : setHealth({ meals: { ...meals, enabled: false } }))} value={meals.enabled} />}
          subtitle="Nur wenn die Mahlzeit noch leer ist"
          title="Mahlzeiten"
        />
        {meals.enabled
          ? MEAL_ROWS.map((row) => <ListRow key={row.key} right={<TimePill onPress={() => setTimeFor(row.key)} time={meals[row.key]} />} title={row.label} />)
          : []}
      </ListGroup>

      <Text tone="muted" variant="bodyS">
        Die Erinnerungen werden für heute und morgen geplant und bei jedem Öffnen der App aktualisiert. Mit dem Knopf +250 ml in der Erinnerung öffnet sich die App und trägt ein Glas ein.
      </Text>

      <TimeWheelModal
        onClose={() => setTimeFor(null)}
        onConfirm={(time) => timeFor && setHealth({ meals: { ...meals, [timeFor]: time } })}
        title="Erinnerungszeit"
        value={timeFor ? meals[timeFor] : "10:00"}
        visible={timeFor !== null}
      />
    </Screen>
  );
}
