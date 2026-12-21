import { useMemo, useState } from "react";
import { Platform, View } from "react-native";
import { SleepCorrectSheet } from "../../components/health/SleepCorrectSheet";
import { SleepMonthView } from "../../components/health/SleepMonthView";
import { SleepNightView } from "../../components/health/SleepNightView";
import { buildSleepOverview } from "../../components/health/sleepOverview";
import { SleepSetup } from "../../components/health/SleepSetup";
import { SleepWeekView } from "../../components/health/SleepWeekView";
import { Screen } from "../../components/layout/Screen";
import { DaySwipe } from "../../components/ui/DaySwipe";
import { Moon, Settings } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { nextAlarmAt } from "../../health/usageEvents";
import { useRememberedState } from "../../hooks/useRememberedState";
import { useSleepActions, useSleepNights, useSleepSettings, useSleepSyncNow } from "../../hooks/useSleep";
import { useUpdateNutritionProfile } from "../../hooks/useNutritionProfile";
import { useHealthNavigation, useHealthRoute } from "../../navigation/healthRoutes";
import { useSleepStore } from "../../store/sleep.store";
import { SleepNight } from "../../types";
import { formatDayTitle, relativeDayLabel, shiftDay, todayDay } from "../../utils/nutritionDay";
import { lastDays, monthBounds } from "../../utils/steps";
import { StepsRange, stepsSwipeTarget } from "../../utils/stepsNavigation";

const RANGES: { label: string; value: StepsRange }[] = [
  { label: "Nacht", value: "day" },
  { label: "Woche", value: "week" },
  { label: "Monat", value: "month" }
];
/** Days loaded before the month of the shown day, enough for a week that starts in the month before and for the rhythm row. */
const LEAD_DAYS = 14;

/** Schlaf: one night with timeline and times, the week as floating bars and the month as a calendar. Board "Health Schlaf". */
export function SleepScreen() {
  const navigation = useHealthNavigation();
  const route = useHealthRoute<"Sleep">();
  const today = todayDay();
  const day = route.params?.day ?? today;
  const [range, setRange] = useRememberedState<StepsRange>("sleep.range", "day");
  const [correcting, setCorrecting] = useState<{ night: SleepNight | null } | null>(null);
  const setupDone = useSleepStore((state) => state.setupDone);
  const setSetupDone = useSleepStore((state) => state.setSetupDone);
  const settings = useSleepSettings();
  const updateProfile = useUpdateNutritionProfile();
  const syncNow = useSleepSyncNow();
  const actions = useSleepActions();
  const bounds = monthBounds(day);
  const query = useSleepNights(shiftDay(bounds.first, -LEAD_DAYS), bounds.last, setupDone && Platform.OS === "android");
  // The next alarm is read once per visit: it only labels the marker of the latest night.
  const alarmAt = useMemo(() => nextAlarmAt(), []);

  const overview = useMemo(() => (query.data ? buildSleepOverview(query.data, day, settings.goalMin, settings.latencyMin, today, alarmAt) : null), [alarmAt, day, query.data, settings.goalMin, settings.latencyMin, today]);
  const recent = useMemo(() => (overview ? lastDays(day, 14).flatMap((entry) => overview.byDay.get(entry) ?? []) : []), [day, overview]);

  const swipeTo = (direction: -1 | 1) => {
    const target = stepsSwipeTarget(day, range, direction, today);
    if (target) navigation.setParams({ day: target });
  };
  const openDay = (target: string) => {
    setRange("day");
    navigation.setParams({ day: target });
  };

  const refresh = async () => {
    if (setupDone) await syncNow();
    await query.refetch();
  };

  const finishSetup = (goalMin: number) => {
    if (goalMin !== settings.goalMin) updateProfile.mutate({ sleepGoalMin: goalMin });
    setSetupDone(true);
    void syncNow();
  };

  const body = () => {
    if (Platform.OS !== "android") return <StateView icon={Moon} message="Der Schlaf wird aus der Handynutzung berechnet, das geht nur auf Android." title="Nur auf Android" type="empty" />;
    if (!setupDone) return <SleepSetup initialGoalMin={settings.goalMin} onDone={finishSetup} />;
    if (query.isLoading) return <SkeletonRows count={4} />;
    if (!overview) return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => void query.refetch()} title="Schlaf konnte nicht geladen werden" type="error" />;
    return (
      <>
        <Segmented onChange={setRange} options={RANGES} value={range} />
        {range === "day" ? (
          <SleepNightView
            onAdd={() => setCorrecting({ night: null })}
            onCorrect={(night) => setCorrecting({ night })}
            onReset={(night) => void actions.reset(night)}
            overview={overview}
            recent={recent}
            title={day === today ? "Letzte Nacht" : `Nacht auf ${formatDayTitle(day)}`}
          />
        ) : null}
        {range === "week" ? <SleepWeekView onOpenDay={openDay} overview={overview} /> : null}
        {range === "month" ? <SleepMonthView onOpenDay={openDay} overview={overview} /> : null}
      </>
    );
  };

  return (
    <View className="flex-1">
      <Screen onRefresh={refresh}>
        <ScreenHeader
          actions={<IconButton accessibilityLabel="Schlaf Einstellungen" icon={Settings} onPress={() => navigation.navigate("SleepSettings")} />}
          onBack={() => navigation.goBack()}
          subtitle={`${relativeDayLabel(day, today)}, ${formatDayTitle(day)}`}
          title="Schlaf"
        />
        <DaySwipe onStep={swipeTo} pageKey={day} pending={query.isPlaceholderData} slide={false}>
          {body()}
        </DaySwipe>
      </Screen>
      <SleepCorrectSheet
        day={day}
        night={correcting?.night ?? null}
        onClose={() => setCorrecting(null)}
        onIgnore={
          correcting?.night
            ? () => {
                const night = correcting.night;
                setCorrecting(null);
                if (night) void actions.ignore(night);
              }
            : undefined
        }
        onSave={(bedAt, wakeAt) => {
          const night = correcting?.night ?? null;
          setCorrecting(null);
          void (night ? actions.correct(night, bedAt, wakeAt) : actions.addManual(day, bedAt, wakeAt));
        }}
        visible={correcting !== null}
      />
    </View>
  );
}
