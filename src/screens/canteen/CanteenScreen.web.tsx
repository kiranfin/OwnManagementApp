import { useState } from "react";
import { View } from "react-native";
import { CanteenLocationSheet } from "../../components/canteen/CanteenLocationSheet";
import { CanteenMealSheet } from "../../components/canteen/CanteenMealSheet";
import { DesktopCanteenDay } from "../../components/canteen/desktop/DesktopCanteenDay";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { ChevronLeft, ChevronRight, MapPin } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { Text } from "../../components/ui/Text";
import { useCanteenLocations, useCanteenWeek } from "../../hooks/useCanteen";
import { CanteenFilter, useCanteenSettingsStore } from "../../store/canteen.store";
import { CanteenMeal } from "../../types";
import { canteenWeek, defaultCanteenDate, filterCounts, PRICE_GROUP_LABELS, shiftIsoDate } from "../../utils/canteen";
import { formatShortDate, toIsoDate } from "../../utils/todoDates";

const PAGE_WIDTH = 1400;
// Five columns while they fit, fewer in a narrow window.
const GRID = { alignItems: "start", display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 176px), 1fr))" } as const;
const FILTERS: { label: string; value: CanteenFilter }[] = [
  { label: "Alle", value: "all" },
  { label: "Vegan", value: "vegan" },
  { label: "Vegetarisch", value: "vegetarian" },
  { label: "Fleisch", value: "meat" },
  { label: "Fisch", value: "fish" }
];

/** Kantine in the Windows app: the whole week side by side, the details of a meal in the panel. */
export function CanteenScreen() {
  const filter = useCanteenSettingsStore((state) => state.filter);
  const setFilter = useCanteenSettingsStore((state) => state.setFilter);
  const priceGroup = useCanteenSettingsStore((state) => state.priceGroup);
  const locationId = useCanteenSettingsStore((state) => state.locationId);
  const [anchor, setAnchor] = useState(defaultCanteenDate);
  const [selected, setSelected] = useState<{ date: string; meal: CanteenMeal } | null>(null);
  const [locationOpen, setLocationOpen] = useState(false);
  const dates = canteenWeek(anchor);
  const menus = useCanteenWeek(dates);
  const locations = useCanteenLocations();

  const today = toIsoDate(new Date());
  const locationName = locations.data?.find((location) => location.id === locationId)?.name ?? menus[0]?.data?.locationName ?? "Mensa";
  // The counts of the chips are those of the whole week.
  const counts = menus.reduce<Record<CanteenFilter, number>>(
    (sum, menu) => {
      if (!menu.data || menu.data.closed) return sum;
      const day = filterCounts(menu.data);
      for (const { value } of FILTERS) sum[value] += day[value];
      return sum;
    },
    { all: 0, fish: 0, meat: 0, vegan: 0, vegetarian: 0 }
  );

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={() => Promise.all(menus.map((menu) => menu.refetch()))}>
      <PageHeader
        actions={
          <>
            <IconButton accessibilityLabel="Vorige Woche" icon={ChevronLeft} onPress={() => setAnchor(shiftIsoDate(anchor, -7))} size={18} tone="plain" />
            <Text tabular variant="label">
              {`${formatShortDate(`${dates[0]}T12:00:00`)} bis ${formatShortDate(`${dates[4]}T12:00:00`)}`}
            </Text>
            <IconButton accessibilityLabel="Nächste Woche" icon={ChevronRight} onPress={() => setAnchor(shiftIsoDate(anchor, 7))} size={18} tone="plain" />
            <Button icon={MapPin} onPress={() => setLocationOpen(true)} size="sm" variant="secondary">
              Mensa wechseln
            </Button>
          </>
        }
        subtitle={`${locationName}, ${PRICE_GROUP_LABELS[priceGroup]}`}
        title="Kantine"
      />

      <ChipRow>
        {FILTERS.filter((item) => item.value === "all" || item.value === filter || counts[item.value] > 0).map((item) => (
          <Chip active={filter === item.value} count={counts[item.value]} key={item.value} label={item.label} onPress={() => setFilter(item.value)} />
        ))}
      </ChipRow>

      <div style={GRID}>
        {dates.map((date, index) => (
          <DesktopCanteenDay
            date={date}
            filter={filter}
            isToday={date === today}
            key={date}
            menu={menus[index]}
            onOpen={(meal) => setSelected({ date, meal })}
            priceGroup={priceGroup}
            selectedId={selected?.date === date ? selected.meal.id : null}
          />
        ))}
      </div>

      <View>
        <Text tone="muted" variant="caption">
          Quelle: Studierendenwerk Stuttgart
        </Text>
      </View>

      <CanteenMealSheet beside date={selected?.date ?? anchor} meal={selected?.meal ?? null} onClose={() => setSelected(null)} priceGroup={priceGroup} />
      <CanteenLocationSheet onClose={() => setLocationOpen(false)} visible={locationOpen} />
    </Screen>
  );
}
