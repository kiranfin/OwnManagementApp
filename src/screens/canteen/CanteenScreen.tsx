import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { CanteenDayStrip } from "../../components/canteen/CanteenDayStrip";
import { CanteenLocationSheet } from "../../components/canteen/CanteenLocationSheet";
import { CanteenMealSheet } from "../../components/canteen/CanteenMealSheet";
import { MainMealCard, MealCarousel, MealSideList } from "../../components/canteen/CanteenMealSections";
import { SafeArea } from "../../components/ui/SafeArea";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Chip } from "../../components/ui/Chip";
import { IconButton } from "../../components/ui/IconButton";
import { MapPin, Utensils } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useCanteenLocations, useCanteenMenu, useCanteenUpcoming } from "../../hooks/useCanteen";
import { CanteenFilter, useCanteenSettingsStore } from "../../store/canteen.store";
import { useTokens } from "../../theme/useTokens";
import { CanteenMeal } from "../../types";
import {
  canteenSections,
  canteenStripDays,
  defaultCanteenDate,
  filterCounts,
  formatCanteenDate,
  PRICE_GROUP_LABELS,
  relativeCanteenDay,
  shiftIsoDate
} from "../../utils/canteen";
import { formatClock } from "../../utils/todoDates";

/** The backend usually answers from its cache in a few ms. The spinner stays at least this long so it does not flicker. */
const MIN_REFRESH_MS = 600;

const FILTERS: { label: string; value: CanteenFilter }[] = [
  { label: "Alle", value: "all" },
  { label: "Vegan", value: "vegan" },
  { label: "Vegetarisch", value: "vegetarian" },
  { label: "Fleisch", value: "meat" },
  { label: "Fisch", value: "fish" }
];

/** Kantine: day strip, diet filter and the menu of the chosen Mensa and day. */
export function CanteenScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const tokens = useTokens();
  const filter = useCanteenSettingsStore((state) => state.filter);
  const setFilter = useCanteenSettingsStore((state) => state.setFilter);
  const priceGroup = useCanteenSettingsStore((state) => state.priceGroup);
  const locationId = useCanteenSettingsStore((state) => state.locationId);
  const [date, setDate] = useState(defaultCanteenDate);
  // The strip stays on the weeks it opened with, so picking a day in the second week does not shift it.
  const [stripAnchor, setStripAnchor] = useState(date);
  const [selectedMeal, setSelectedMeal] = useState<CanteenMeal | null>(null);
  const [locationOpen, setLocationOpen] = useState(false);
  // Only a pull sets this. menu.isRefetching would also show the spinner for background refetches.
  const [pullRefreshing, setPullRefreshing] = useState(false);

  const locations = useCanteenLocations();
  const menu = useCanteenMenu(date);
  const day = menu.data;
  const closed = Boolean(day?.closed);
  const nextOpen = useCanteenUpcoming(closed ? shiftIsoDate(date, 1) : null);

  const days = useMemo(() => canteenStripDays(stripAnchor), [stripAnchor]);
  const sections = useMemo(() => (day && !day.closed ? canteenSections(day, filter) : null), [day, filter]);
  const counts = useMemo(() => (day ? filterCounts(day) : null), [day]);

  const locationName = locations.data?.find((location) => location.id === locationId)?.name ?? day?.locationName ?? "Mensa";
  const nextDay = nextOpen.data?.day ?? null;

  const selectDate = (next: string) => {
    if (!days.some((item) => item.date === next)) setStripAnchor(next);
    setDate(next);
  };

  const pullToRefresh = async () => {
    setPullRefreshing(true);
    try {
      await Promise.all([menu.refetch(), new Promise((resolve) => setTimeout(resolve, MIN_REFRESH_MS))]);
    } finally {
      setPullRefreshing(false);
    }
  };

  const hasMeals = Boolean(sections && (sections.mains.length || sections.carousels.length || sections.sides.length));

  return (
    <>
      <SafeArea className="flex-1 bg-paper">
        <ScrollView
          contentContainerClassName="gap-4 p-4 pb-8"
          refreshControl={
            <RefreshControl colors={[tokens.accent]} onRefresh={() => void pullToRefresh()} refreshing={pullRefreshing} tintColor={tokens.accentText} />
          }
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader
            actions={<IconButton accessibilityLabel="Mensa wechseln" icon={MapPin} onPress={() => setLocationOpen(true)} />}
            onBack={() => navigation?.goBack()}
            subtitle={`${locationName}, ${PRICE_GROUP_LABELS[priceGroup]}`}
            title="Kantine"
          />

          <CanteenDayStrip days={days} onSelect={selectDate} selected={date} />

          {menu.isLoading ? (
            <SkeletonRows count={5} />
          ) : menu.isError ? (
            <StateView actionLabel="Erneut versuchen" message={menu.error.message} onAction={() => menu.refetch()} title="Speiseplan konnte nicht geladen werden" />
          ) : closed ? (
            <Card className="items-center">
              <View className="size-14 items-center justify-center rounded-full bg-surface-sunken">
                <Utensils color={tokens.inkMuted} size={24} />
              </View>
              <Text variant="h5">Kein Speiseplan</Text>
              <Text className="text-center" tone="muted" variant="body">
                {`Die ${locationName} hat ${relativeCanteenDay(date)} geschlossen oder der Plan ist noch nicht online.`}
              </Text>
              {nextDay ? (
                <Button onPress={() => selectDate(nextDay.date)} variant="secondary">
                  {`Zu ${formatCanteenDate(nextDay.date).split(",")[0]} springen`}
                </Button>
              ) : null}
            </Card>
          ) : day && sections && counts ? (
            <>
              <ScrollView className="-mx-4" contentContainerClassName="gap-2 px-4" horizontal showsHorizontalScrollIndicator={false}>
                {FILTERS.filter((item) => item.value === "all" || item.value === filter || counts[item.value] > 0).map((item) => (
                  <Chip active={filter === item.value} count={counts[item.value]} key={item.value} label={item.label} onPress={() => setFilter(item.value)} />
                ))}
              </ScrollView>

              {hasMeals ? (
                <>
                  {sections.mains.length ? (
                    <View className="gap-2">
                      <SectionTitle>Hauptgerichte</SectionTitle>
                      {sections.mains.map((meal) => (
                        <MainMealCard key={meal.id} meal={meal} onPress={() => setSelectedMeal(meal)} priceGroup={priceGroup} />
                      ))}
                    </View>
                  ) : null}

                  {sections.carousels.map((category) => (
                    <MealCarousel category={category} key={category.name} onOpen={setSelectedMeal} priceGroup={priceGroup} />
                  ))}

                  {sections.sides.map((category) => (
                    <MealSideList category={category} key={category.name} onOpen={setSelectedMeal} priceGroup={priceGroup} />
                  ))}
                </>
              ) : (
                <StateView icon={Utensils} message="Für diesen Filter gibt es heute nichts. Tippe auf Alle." title="Nichts Passendes" />
              )}

              <Text className="mx-1" tone="muted" variant="caption">
                {`Stand ${formatClock(day.fetchedAt)}, Quelle: Studierendenwerk Stuttgart`}
              </Text>
            </>
          ) : null}
        </ScrollView>
      </SafeArea>

      <CanteenMealSheet date={date} meal={selectedMeal} onClose={() => setSelectedMeal(null)} priceGroup={priceGroup} />
      <CanteenLocationSheet onClose={() => setLocationOpen(false)} visible={locationOpen} />
    </>
  );
}
