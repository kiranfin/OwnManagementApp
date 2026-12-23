import { useRef } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { CanteenStripDay, formatCanteenDate } from "../../utils/canteen";
import { Text } from "../ui/Text";

const DAY_WIDTH = 56;
const DAY_GAP = 8;
const LEAD_DAYS = 2;

type CanteenDayStripProps = {
  days: CanteenStripDay[];
  onSelect: (date: string) => void;
  selected: string;
};

/** Horizontal strip of weekdays. The selected day is filled with the accent, today has a dot. */
export function CanteenDayStrip({ days, onSelect, selected }: CanteenDayStripProps) {
  const scrollRef = useRef<ScrollView>(null);
  const didInitialScroll = useRef(false);
  const selectedIndex = Math.max(0, days.findIndex((day) => day.date === selected));

  // Bring the selected day into view once. onLayout fires again on later layout changes (refresh, loading),
  // scrolling every time would undo where the user swiped the strip to.
  const scrollToSelected = () => {
    if (didInitialScroll.current) return;
    didInitialScroll.current = true;
    scrollRef.current?.scrollTo({ animated: false, x: Math.max(0, selectedIndex - LEAD_DAYS) * (DAY_WIDTH + DAY_GAP) });
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      className="-mx-4"
      contentContainerClassName="gap-2 px-4"
      horizontal
      onLayout={scrollToSelected}
      ref={scrollRef}
      showsHorizontalScrollIndicator={false}
    >
      {days.map((day) => {
        const active = day.date === selected;
        return (
          <Pressable
            accessibilityLabel={formatCanteenDate(day.date)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className={`h-16 w-14 items-center justify-center gap-0.5 rounded-md border active:opacity-70 ${active ? "border-accent bg-accent" : "border-line bg-surface"} ${day.isPast && !active ? "opacity-50" : ""}`}
            key={day.date}
            onPress={() => onSelect(day.date)}
          >
            <Text tone={active ? "onAccent" : "muted"} variant="caption">
              {day.weekday}
            </Text>
            <Text tabular tone={active ? "onAccent" : "ink"} variant="h5">
              {day.dayNumber}
            </Text>
            <View className={`size-1 rounded-full ${day.isToday ? (active ? "bg-on-accent" : "bg-accent") : "bg-transparent"}`} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
