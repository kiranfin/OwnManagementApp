import { useMemo, useState } from "react";
import { View } from "react-native";
import { StepGoalSheet } from "../../components/health/StepGoalSheet";
import { StepsDayView } from "../../components/health/StepsDayView";
import { StepsMonthView } from "../../components/health/StepsMonthView";
import { buildStepsOverview, StepsOverview } from "../../components/health/stepsOverview";
import { StepsWeekView } from "../../components/health/StepsWeekView";
import { Screen } from "../../components/layout/Screen";
import { DaySwipe } from "../../components/ui/DaySwipe";
import { Footprints, Target } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { useNutritionDay, usePrefetchNutritionDay } from "../../hooks/useNutritionDay";
import { useNutritionProfile, useUpdateNutritionProfile } from "../../hooks/useNutritionProfile";
import { useConnectSteps, useHourlySteps, useStepsConnected, useStepsRange } from "../../hooks/useSteps";
import { useHealthNavigation, useHealthRoute } from "../../navigation/healthRoutes";
import { formatDayTitle, relativeDayLabel, shiftDay, todayDay } from "../../utils/nutritionDay";
import { averageSteps, formatSteps, lastDays, monthBounds } from "../../utils/steps";
import { StepsRange, stepsSwipeTarget } from "../../utils/stepsNavigation";
import { useRememberedState } from "../../hooks/useRememberedState";

const RANGES: { label: string; value: StepsRange }[] = [
  { label: "Tag", value: "day" },
  { label: "Woche", value: "week" },
  { label: "Monat", value: "month" }
];
/** Days loaded before the shown one, enough for the week, the month and a long streak. */
const HISTORY_DAYS = 60;

function goalHint(overview: StepsOverview) {
  const week = lastDays(overview.day);
  const reached = week.filter((day) => (overview.byDay.get(day) ?? 0) >= overview.goal).length;
  return `Im Schnitt der letzten 7 Tage: ${formatSteps(averageSteps(overview.byDay, week))} Schritte. Das Ziel hast du an ${reached} von 7 Tagen geschafft.`;
}

/** Schritte: one day with ring, hours and streak, the week as bars and the month as a calendar. Board "Schritte". */
export function StepsScreen() {
  const navigation = useHealthNavigation();
  const route = useHealthRoute<"Steps">();
  const today = todayDay();
  const day = route.params?.day ?? today;
  const [range, setRange] = useRememberedState<StepsRange>("steps.range", "day");
  const [goalOpen, setGoalOpen] = useState(false);
  const connected = useStepsConnected();
  const connect = useConnectSteps();
  const dayQuery = useNutritionDay(day);
  const prefetchDay = usePrefetchNutritionDay();
  const from = useMemo(() => {
    const history = shiftDay(day, -HISTORY_DAYS);
    const monthStart = monthBounds(day).first;
    return monthStart < history ? monthStart : history;
  }, [day]);
  const rangeQuery = useStepsRange(from, day);
  const hourly = useHourlySteps(day, connected);
  const profile = useNutritionProfile();
  const updateProfile = useUpdateNutritionProfile();

  const overview = useMemo(
    () => (dayQuery.data && rangeQuery.data ? buildStepsOverview(dayQuery.data, rangeQuery.data, hourly.data, today) : null),
    [dayQuery.data, hourly.data, rangeQuery.data, today]
  );

  const swipeTo = (direction: -1 | 1) => {
    const target = stepsSwipeTarget(day, range, direction, today);
    if (target) navigation.setParams({ day: target });
  };

  const prefetchNeighbours = () => {
    for (const direction of [-1, 1] as const) {
      const target = stepsSwipeTarget(day, range, direction, today);
      if (target) prefetchDay(target);
    }
  };

  const body = () => {
    if (!connected) {
      return <StateView actionLabel="Mit Health Connect verbinden" icon={Footprints} message="Verbinde Health Connect, dann siehst du hier, wie viel du gegangen bist." onAction={() => void connect()} title="Noch nicht verbunden" type="empty" />;
    }
    if (dayQuery.isLoading || rangeQuery.isLoading) return <SkeletonRows count={4} />;
    if (!overview) {
      const error = dayQuery.error ?? rangeQuery.error;
      return <StateView actionLabel="Erneut versuchen" message={error?.message} onAction={() => void Promise.all([dayQuery.refetch(), rangeQuery.refetch()])} title="Schritte konnten nicht geladen werden" type="error" />;
    }
    return (
      <>
        <Segmented onChange={setRange} options={RANGES} value={range} />
        {range === "day" ? <StepsDayView hours={hourly.data} overview={overview} /> : null}
        {range === "week" ? <StepsWeekView overview={overview} /> : null}
        {range === "month" ? <StepsMonthView overview={overview} /> : null}
      </>
    );
  };

  return (
    <View className="flex-1">
      <Screen onRefresh={async () => Promise.all([dayQuery.refetch(), rangeQuery.refetch(), hourly.refetch()])}>
        <ScreenHeader
          actions={<IconButton accessibilityLabel="Schrittziel" icon={Target} onPress={() => setGoalOpen(true)} />}
          onBack={() => navigation.goBack()}
          subtitle={`${relativeDayLabel(day, today)}, ${formatDayTitle(day)}`}
          title="Schritte"
        />
        <DaySwipe onDragStart={prefetchNeighbours} onStep={swipeTo} pageKey={day} pending={dayQuery.isPlaceholderData || rangeQuery.isPlaceholderData} slide={false}>
          {body()}
        </DaySwipe>
      </Screen>
      <StepGoalSheet
        hint={overview ? goalHint(overview) : null}
        onClose={() => setGoalOpen(false)}
        onSave={(patch) => {
          setGoalOpen(false);
          updateProfile.mutate(patch);
        }}
        profile={profile.data}
        visible={goalOpen}
      />
    </View>
  );
}
