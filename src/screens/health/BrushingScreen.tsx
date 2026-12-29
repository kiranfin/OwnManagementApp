import { useState } from "react";
import { View } from "react-native";
import { BrushingAddSheet } from "../../components/health/BrushingAddSheet";
import { BrushingDayView } from "../../components/health/BrushingDayView";
import { BrushingDetailSheet } from "../../components/health/BrushingDetailSheet";
import { BrushingMonthView } from "../../components/health/BrushingMonthView";
import { brushingDayText } from "../../components/health/brushingText";
import { BrushingWeekView } from "../../components/health/BrushingWeekView";
import { Screen } from "../../components/layout/Screen";
import { DaySwipe } from "../../components/ui/DaySwipe";
import { SlidersHorizontal } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { Segmented } from "../../components/ui/Segmented";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { useBrushFetch, useBrushRow } from "../../hooks/useBrush";
import { useBrushingActions, useBrushingGoal, useBrushingHistory } from "../../hooks/useBrushing";
import { useRememberedState } from "../../hooks/useRememberedState";
import { useHealthNavigation, useHealthRoute } from "../../navigation/healthRoutes";
import { BrushingSession } from "../../types";
import { brushingToday } from "../../utils/brushing";
import { formatDayTitle, relativeDayLabel, shiftDay } from "../../utils/nutritionDay";
import { StepsRange, stepsSwipeTarget } from "../../utils/stepsNavigation";
import { parseIsoDate } from "../../utils/todoDates";

const RANGES: { label: string; value: StepsRange }[] = [
  { label: "Tag", value: "day" },
  { label: "Woche", value: "week" },
  { label: "Monat", value: "month" }
];

function subtitleFor(range: StepsRange, day: string, today: string) {
  if (range === "month") return parseIsoDate(day)?.toLocaleDateString("de-DE", { month: "long" }) ?? day;
  if (range === "week") return day === today ? "Letzte 7 Tage" : `Bis ${formatDayTitle(day)}`;
  const recent = day === today || day === shiftDay(today, -1);
  return recent ? `${relativeDayLabel(day, today)}, ${formatDayTitle(day)}` : formatDayTitle(day);
}

/** Zähne: the brushings of a day with duration and pressure, the week as bars and the month as a calendar. Board "Health Zähneputzen". */
export function BrushingScreen() {
  const navigation = useHealthNavigation();
  const route = useHealthRoute<"Brushing">();
  const today = brushingToday();
  // Before 05:00 the calendar is already a day ahead, there is nothing to show there yet.
  const day = route.params?.day && route.params.day < today ? route.params.day : today;
  const [range, setRange] = useRememberedState<StepsRange>("brushing.range", "day");
  const [open, setOpen] = useState<BrushingSession | null>(null);
  const [adding, setAdding] = useState(false);
  const { goalSec, perDay } = useBrushingGoal();
  const { byDay, query } = useBrushingHistory(day);
  const actions = useBrushingActions();
  const brush = useBrushRow();
  const fetchBrush = useBrushFetch();

  const swipeTo = (direction: -1 | 1) => {
    const target = stepsSwipeTarget(day, range, direction, today);
    if (target) navigation.setParams({ day: target });
  };
  const openDay = (target: string) => {
    setRange("day");
    navigation.setParams({ day: target });
  };
  const openBrush = () => navigation.navigate("BrushSettings");

  const refresh = async () => {
    // A brush out of reach must not keep the list from loading, the row below shows the last fetch.
    await fetchBrush().catch((error: unknown) => console.warn("Zahnbürste konnte nicht gelesen werden", error));
    await query.refetch();
  };

  const body = () => {
    if (query.isLoading) return <SkeletonRows count={4} />;
    if (!byDay) return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => void query.refetch()} title="Zähne konnten nicht geladen werden" type="error" />;
    return (
      <>
        <Segmented onChange={setRange} options={RANGES} value={range} />
        {range === "day" ? (
          <BrushingDayView
            brush={brush}
            goalSec={goalSec}
            onAdd={() => setAdding(true)}
            onOpen={setOpen}
            onOpenBrush={openBrush}
            perDay={perDay}
            sessions={byDay.get(day) ?? []}
            text={brushingDayText(byDay, day, today, perDay)}
          />
        ) : null}
        {range === "week" ? <BrushingWeekView byDay={byDay} day={day} goalSec={goalSec} onOpenDay={openDay} perDay={perDay} today={today} /> : null}
        {range === "month" ? <BrushingMonthView byDay={byDay} day={day} onOpenDay={openDay} perDay={perDay} today={today} /> : null}
      </>
    );
  };

  return (
    <View className="flex-1">
      <Screen onRefresh={refresh}>
        <ScreenHeader
          actions={<IconButton accessibilityLabel="Bürste und Ziel einstellen" icon={SlidersHorizontal} onPress={openBrush} />}
          onBack={() => navigation.goBack()}
          subtitle={subtitleFor(range, day, today)}
          title="Zähne"
        />
        <DaySwipe onStep={swipeTo} pageKey={day} pending={query.isPlaceholderData} slide={false}>
          {body()}
        </DaySwipe>
      </Screen>
      <BrushingDetailSheet
        goalSec={goalSec}
        onClose={() => setOpen(null)}
        onDelete={(session) => {
          setOpen(null);
          actions.remove(session);
        }}
        session={open}
      />
      <BrushingAddSheet
        onClose={() => setAdding(false)}
        onSave={(minutes, durationSec) => {
          setAdding(false);
          void actions.addManual(day, minutes, durationSec);
        }}
        visible={adding}
      />
    </View>
  );
}
