import { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { CanteenLocationSheet } from "../../components/canteen/CanteenLocationSheet";
import { CanteenMealSheet } from "../../components/canteen/CanteenMealSheet";
import { MealPhoto } from "../../components/canteen/MealPhoto";
import { MealTags } from "../../components/canteen/MealTags";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { Chip } from "../../components/ui/Chip";
import { IconButton } from "../../components/ui/IconButton";
import { MapPin, Utensils } from "../../components/ui/icons";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { SectionTitle } from "../../components/ui/Typography";
import { useCanteenLocations, useCanteenMenu, useCanteenUpcoming } from "../../hooks/useCanteen";
import { CanteenFilter, useCanteenSettingsStore } from "../../store/canteen.store";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { CanteenCategory, CanteenMeal, CanteenPriceGroup } from "../../types";
import {
  CanteenStripDay,
  canteenSections,
  canteenStripDays,
  defaultCanteenDate,
  dietLabel,
  filterCounts,
  formatCanteenDate,
  mealPrice,
  PRICE_GROUP_LABELS,
  relativeCanteenDay,
  shiftIsoDate
} from "../../utils/canteen";
import { formatClock } from "../../utils/todoDates";

const DAY_WIDTH = 56;
const DAY_GAP = 8;
/** The backend usually answers from its cache in a few ms. The spinner stays at least this long so it does not flicker. */
const MIN_REFRESH_MS = 600;

const FILTERS: { label: string; value: CanteenFilter }[] = [
  { label: "Alle", value: "all" },
  { label: "Vegan", value: "vegan" },
  { label: "Vegetarisch", value: "vegetarian" },
  { label: "Fleisch", value: "meat" },
  { label: "Fisch", value: "fish" }
];

function DayStrip({ days, onSelect, selected }: { days: CanteenStripDay[]; onSelect: (date: string) => void; selected: string }) {
  const colors = useThemeColors();
  const scrollRef = useRef<ScrollView>(null);
  const didInitialScroll = useRef(false);
  const selectedIndex = Math.max(0, days.findIndex((day) => day.date === selected));

  // Bring the selected day into view once. onLayout fires again on later layout changes (refresh, loading),
  // scrolling every time would undo where the user swiped the strip to.
  const scrollToSelected = () => {
    if (didInitialScroll.current) return;
    didInitialScroll.current = true;
    scrollRef.current?.scrollTo({ animated: false, x: Math.max(0, selectedIndex - 2) * (DAY_WIDTH + DAY_GAP) });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.strip}
      horizontal
      onLayout={scrollToSelected}
      ref={scrollRef}
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
    >
      {days.map((day) => {
        const active = day.date === selected;
        return (
          <Pressable
            accessibilityLabel={formatCanteenDate(day.date)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            key={day.date}
            onPress={() => onSelect(day.date)}
            style={({ pressed }) => [
              styles.day,
              {
                backgroundColor: active ? colors.text : colors.card,
                borderColor: active ? colors.text : colors.border,
                opacity: day.isPast && !active ? 0.5 : pressed ? 0.7 : 1
              }
            ]}
          >
            <Text style={[styles.dayWeekday, { color: active ? colors.card : colors.muted }]}>{day.weekday}</Text>
            <Text style={[styles.dayNumber, { color: active ? colors.card : colors.text }]}>{day.dayNumber}</Text>
            <View style={[styles.dayDot, { backgroundColor: day.isToday ? colors.primary : "transparent" }]} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function MainMealCard({ meal, onPress, priceGroup }: { meal: CanteenMeal; onPress: () => void; priceGroup: CanteenPriceGroup }) {
  const colors = useThemeColors();
  const kcal = meal.nutrition?.energyKcal;

  return (
    <Card onPress={onPress} style={styles.mainCard}>
      <View>
        <MealPhoto iconSize={32} style={styles.mainPhoto} uri={meal.imageUrl} />
        <Text numberOfLines={1} style={[styles.photoBadge, { backgroundColor: colors.card, color: colors.text }]}>
          {meal.subcategory ?? meal.category}
        </Text>
      </View>
      <View style={styles.mainBody}>
        <View style={styles.mainTitleRow}>
          <Text style={[styles.mainName, { color: colors.text }]}>{meal.name}</Text>
          <Text style={[styles.mainPrice, { color: colors.text }]}>{mealPrice(meal, priceGroup)}</Text>
        </View>
        <View style={styles.mainMetaRow}>
          <MealTags meal={meal} />
          {kcal ? <Text style={[styles.kcal, { color: colors.muted }]}>{`${Math.round(kcal)} kcal / ${meal.nutrition?.per}`}</Text> : null}
        </View>
      </View>
    </Card>
  );
}

function CarouselSection({
  category,
  onOpen,
  priceGroup
}: {
  category: CanteenCategory;
  onOpen: (meal: CanteenMeal) => void;
  priceGroup: CanteenPriceGroup;
}) {
  const colors = useThemeColors();

  return (
    <View style={styles.section}>
      <SectionTitle>{`${category.name} · ${category.meals.length}`}</SectionTitle>
      <ScrollView contentContainerStyle={styles.carousel} horizontal showsHorizontalScrollIndicator={false} style={styles.bleed}>
        {category.meals.map((meal) => {
          const tag = dietLabel(meal) ?? meal.labels[0] ?? meal.subcategory;
          return (
            <Pressable
              accessibilityRole="button"
              key={meal.id}
              onPress={() => onOpen(meal)}
              style={({ pressed }) => [
                styles.carouselCard,
                { backgroundColor: colors.card, borderColor: colors.border },
                pressed && styles.pressed
              ]}
            >
              <MealPhoto style={styles.carouselPhoto} uri={meal.imageUrl} />
              <View style={styles.carouselBody}>
                <Text numberOfLines={2} style={[styles.carouselName, { color: colors.text }]}>
                  {meal.name}
                </Text>
                <View style={styles.carouselFooter}>
                  <Text
                    numberOfLines={1}
                    style={[styles.carouselTag, { color: dietLabel(meal) ? colors.successText : colors.muted }]}
                  >
                    {tag ?? ""}
                  </Text>
                  <Text style={[styles.carouselPrice, { color: colors.text }]}>{mealPrice(meal, priceGroup)}</Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function SideSection({
  category,
  onOpen,
  priceGroup
}: {
  category: CanteenCategory;
  onOpen: (meal: CanteenMeal) => void;
  priceGroup: CanteenPriceGroup;
}) {
  const colors = useThemeColors();
  const unit = category.meals.every((meal) => meal.prices.unit) ? category.meals[0].prices.unit : null;

  return (
    <View style={styles.section}>
      <SectionTitle>{unit ? `${category.name} · Preis pro ${unit}` : category.name}</SectionTitle>
      <View style={[styles.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {category.meals.map((meal, index) => {
          const diet = dietLabel(meal);
          const sub = diet ?? meal.labels[0] ?? meal.subcategory;
          const rowUnit = !unit && meal.prices.unit ? ` / ${meal.prices.unit}` : "";
          return (
            <Pressable
              accessibilityRole="button"
              key={meal.id}
              onPress={() => onOpen(meal)}
              style={({ pressed }) => [
                styles.row,
                index > 0 && { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
                pressed && styles.pressed
              ]}
            >
              <MealPhoto iconSize={18} style={styles.rowPhoto} uri={meal.imageUrl} />
              <View style={styles.rowText}>
                <Text numberOfLines={2} style={[styles.rowName, { color: colors.text }]}>
                  {meal.name}
                </Text>
                {sub ? (
                  <Text numberOfLines={1} style={[styles.rowSub, { color: diet ? colors.successText : colors.muted }]}>
                    {sub}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.rowPrice, { color: colors.text }]}>{`${mealPrice(meal, priceGroup)}${rowUnit}`}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function CanteenScreen({ navigation }: { navigation?: any }) {
  const colors = useThemeColors();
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
      <Screen scroll={false}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              colors={[colors.primary]}
              onRefresh={() => void pullToRefresh()}
              refreshing={pullRefreshing}
              tintColor={colors.accentText}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader
            actions={<IconButton accessibilityLabel="Mensa wechseln" icon={MapPin} onPress={() => setLocationOpen(true)} />}
            onBack={() => navigation?.goBack()}
            subtitle={`${locationName} · ${PRICE_GROUP_LABELS[priceGroup]}`}
            title="Kantine"
          />

          <DayStrip days={days} onSelect={selectDate} selected={date} />

          {menu.isLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.accentText} size="large" />
            </View>
          ) : menu.isError ? (
            <StateView message={menu.error.message} title="Speiseplan konnte nicht geladen werden" />
          ) : closed ? (
            <Card style={styles.closedCard}>
              <View style={[styles.closedBadge, { backgroundColor: colors.input }]}>
                <Utensils color={colors.muted} size={24} />
              </View>
              <Text style={[styles.closedTitle, { color: colors.text }]}>Kein Speiseplan</Text>
              <Text style={[styles.closedText, { color: colors.muted }]}>
                {`Die ${locationName} hat ${relativeCanteenDay(date)} geschlossen oder der Plan ist noch nicht online.`}
              </Text>
              {nextDay ? (
                <PrimaryButton onPress={() => selectDate(nextDay.date)} style={styles.closedButton} variant="secondary">
                  {`Zu ${formatCanteenDate(nextDay.date).split(",")[0]} springen`}
                </PrimaryButton>
              ) : null}
            </Card>
          ) : day && sections && counts ? (
            <>
              <ScrollView contentContainerStyle={styles.chips} horizontal showsHorizontalScrollIndicator={false} style={styles.bleed}>
                {FILTERS.filter((item) => item.value === "all" || item.value === filter || counts[item.value] > 0).map((item) => (
                  <Chip
                    active={filter === item.value}
                    count={counts[item.value]}
                    key={item.value}
                    label={item.label}
                    onPress={() => setFilter(item.value)}
                  />
                ))}
              </ScrollView>

              {hasMeals ? (
                <>
                  {sections.mains.length ? (
                    <View style={styles.section}>
                      <SectionTitle>Hauptgerichte</SectionTitle>
                      {sections.mains.map((meal) => (
                        <MainMealCard key={meal.id} meal={meal} onPress={() => setSelectedMeal(meal)} priceGroup={priceGroup} />
                      ))}
                    </View>
                  ) : null}

                  {sections.carousels.map((category) => (
                    <CarouselSection category={category} key={category.name} onOpen={setSelectedMeal} priceGroup={priceGroup} />
                  ))}

                  {sections.sides.map((category) => (
                    <SideSection category={category} key={category.name} onOpen={setSelectedMeal} priceGroup={priceGroup} />
                  ))}
                </>
              ) : (
                <StateView message="Für diesen Filter gibt es heute nichts. Tippe auf „Alle“." title="Nichts passendes" />
              )}

              <Text style={[styles.footer, { color: colors.muted }]}>
                {`Stand ${formatClock(day.fetchedAt)} · Quelle: Studierendenwerk Stuttgart`}
              </Text>
            </>
          ) : null}
        </ScrollView>
      </Screen>

      <CanteenMealSheet date={date} meal={selectedMeal} onClose={() => setSelectedMeal(null)} priceGroup={priceGroup} />
      <CanteenLocationSheet onClose={() => setLocationOpen(false)} visible={locationOpen} />
    </>
  );
}

const styles = StyleSheet.create({
  bleed: {
    flexGrow: 0,
    marginHorizontal: -spacing.lg
  },
  carousel: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg
  },
  carouselBody: {
    flex: 1,
    gap: 6,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: 10
  },
  carouselCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
    width: 200
  },
  carouselFooter: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    justifyContent: "space-between"
  },
  carouselName: {
    fontSize: 14,
    fontWeight: "600",
    height: 38,
    lineHeight: 19
  },
  carouselPhoto: {
    height: 112,
    width: "100%"
  },
  carouselPrice: {
    fontSize: 15,
    fontWeight: "700"
  },
  carouselTag: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "600"
  },
  chips: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg
  },
  closedBadge: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 56,
    justifyContent: "center",
    width: 56
  },
  closedButton: {
    alignSelf: "stretch",
    marginTop: spacing.sm
  },
  closedCard: {
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl
  },
  closedText: {
    ...typography.meta,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center"
  },
  closedTitle: {
    ...typography.section
  },
  content: {
    gap: spacing.lg,
    paddingBottom: 116
  },
  day: {
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 2,
    height: 64,
    justifyContent: "center",
    width: DAY_WIDTH
  },
  dayDot: {
    borderRadius: radius.full,
    height: 5,
    width: 5
  },
  dayNumber: {
    ...typography.section
  },
  dayWeekday: {
    fontSize: 12,
    fontWeight: "600"
  },
  footer: {
    fontSize: 12,
    fontWeight: "500",
    marginHorizontal: 4
  },
  kcal: {
    fontSize: 12,
    fontWeight: "500"
  },
  list: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md
  },
  loading: {
    alignItems: "center",
    paddingVertical: 48
  },
  mainBody: {
    gap: spacing.sm,
    paddingBottom: 14,
    paddingHorizontal: 14,
    paddingTop: spacing.md
  },
  mainCard: {
    gap: 0,
    overflow: "hidden",
    padding: 0
  },
  mainMetaRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  mainName: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 21
  },
  mainPhoto: {
    height: 156,
    width: "100%"
  },
  mainPrice: {
    ...typography.section
  },
  mainTitleRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md
  },
  photoBadge: {
    ...typography.overline,
    borderRadius: radius.full,
    fontSize: 11,
    left: spacing.md,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 4,
    position: "absolute",
    top: spacing.md
  },
  pressed: {
    opacity: 0.6
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm
  },
  rowName: {
    ...typography.body
  },
  rowPhoto: {
    borderRadius: radius.sm,
    height: 44,
    width: 44
  },
  rowPrice: {
    fontSize: 15,
    fontWeight: "600"
  },
  rowSub: {
    fontSize: 12,
    fontWeight: "500"
  },
  rowText: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  section: {
    gap: 10
  },
  strip: {
    gap: DAY_GAP,
    paddingHorizontal: spacing.lg
  }
});
