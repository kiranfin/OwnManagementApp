import { useEffect, useRef, useState } from "react";
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, View } from "react-native";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Text } from "../ui/Text";

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const PADDING = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);

const HOURS = Array.from({ length: 24 }, (_, index) => index);
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);

function pad(value: number) {
  return `${value}`.padStart(2, "0");
}

function parseTime(value: string, fallback: string) {
  const match = (value || fallback).match(/^(\d{1,2}):(\d{2})$/) ?? fallback.match(/^(\d{1,2}):(\d{2})$/);
  return { hours: Number(match?.[1] ?? 9), minutes: Number(match?.[2] ?? 0) };
}

type WheelProps = {
  /** Text shown for a value, defaults to a zero padded number. */
  formatLabel?: (value: number) => string;
  onChange: (value: number) => void;
  value: number;
  values: number[];
  /** Column width, defaults to 84. */
  width?: number;
};

export function Wheel({ formatLabel = pad, onChange, values, value, width = 84 }: WheelProps) {
  const scrollRef = useRef<ScrollView>(null);
  const initialIndex = Math.max(0, values.indexOf(value));
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  /** The finger moves the wheel (or it still rolls on), as opposed to a jump after a tap. */
  const dragging = useRef(false);

  const indexFromEvent = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    Math.min(values.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT)));

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = indexFromEvent(event);
    dragging.current = false;
    setActiveIndex(index);
    onChange(values[index]);
  };

  return (
    <View style={{ height: WHEEL_HEIGHT, width }}>
      <View className="absolute inset-x-0 rounded-sm bg-surface-sunken" pointerEvents="none" style={{ height: ITEM_HEIGHT, top: PADDING }} />
      <ScrollView
        contentContainerStyle={{ paddingVertical: PADDING }}
        decelerationRate="fast"
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        onLayout={() => scrollRef.current?.scrollTo({ animated: false, y: initialIndex * ITEM_HEIGHT })}
        onMomentumScrollEnd={settle}
        onScroll={(event) => {
          const index = indexFromEvent(event);
          if (index === activeIndex || !dragging.current) return;
          setActiveIndex(index);
          // Reported while it still rolls, so "Fertig" takes the value on screen and not the one before the swipe.
          onChange(values[index]);
        }}
        onScrollBeginDrag={() => (dragging.current = true)}
        onScrollEndDrag={(event) => {
          // Android without momentum never fires onMomentumScrollEnd.
          if (!event.nativeEvent.velocity?.y) settle(event);
        }}
        ref={scrollRef}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
      >
        {values.map((item, index) => {
          const distance = Math.abs(index - activeIndex);
          return (
            <Pressable
              accessibilityLabel={formatLabel(item)}
              className="items-center justify-center"
              key={item}
              onPress={() => {
                dragging.current = false;
                scrollRef.current?.scrollTo({ animated: true, y: index * ITEM_HEIGHT });
                setActiveIndex(index);
                onChange(item);
              }}
              style={{ height: ITEM_HEIGHT }}
            >
              <Text
                adjustsFontSizeToFit
                className={distance === 0 ? "text-[22px] font-bold" : "text-[22px] font-semibold"}
                numberOfLines={1}
                style={{ opacity: distance === 0 ? 1 : distance === 1 ? 0.7 : 0.35 }}
                tabular
                tone={distance === 0 ? "ink" : "muted"}
              >
                {formatLabel(item)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

type TimeWheelModalProps = {
  /** Start time, used for the duration shortcuts when picking an end time. */
  anchor?: string;
  onClear?: () => void;
  onClose: () => void;
  onConfirm: (time: string) => void;
  title: string;
  value: string;
  visible: boolean;
};

/** Hour/minute wheel picker (5-minute steps) in a centered card. */
export function TimeWheelModal({ anchor, onClear, onClose, onConfirm, title, value, visible }: TimeWheelModalProps) {
  const fallback = anchor ? addMinutes(anchor, 60) : "09:00";
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [wheelKey, setWheelKey] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const parsed = parseTime(value, fallback);
    setHours(parsed.hours);
    setMinutes(Math.min(55, Math.round(parsed.minutes / 5) * 5));
    setWheelKey((key) => key + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the wheel starts from the value only when it opens, scrolling must not be reset
  }, [visible]);

  const applyTime = (time: string) => {
    const parsed = parseTime(time, fallback);
    setHours(parsed.hours);
    setMinutes(parsed.minutes - (parsed.minutes % 5));
    setWheelKey((key) => key + 1);
  };

  const shortcuts = anchor
    ? [
        { label: "+30 Min.", minutes: 30 },
        { label: "+1 Std.", minutes: 60 },
        { label: "+2 Std.", minutes: 120 }
      ]
    : [];

  return (
    <Dialog className="w-[84%] gap-4" onClose={onClose} visible={visible}>
      <Text className="text-center" variant="h5">
        {title}
      </Text>

      <View className="flex-row items-center justify-center gap-2" key={wheelKey}>
        <Wheel onChange={setHours} value={hours} values={HOURS} />
        <Text className="mb-1" variant="h3">
          :
        </Text>
        <Wheel onChange={setMinutes} value={minutes} values={MINUTES} />
      </View>

      {shortcuts.length ? (
        <View className="flex-row gap-2">
          {shortcuts.map((shortcut) => (
            <Pressable
              accessibilityRole="button"
              className="h-11 flex-1 items-center justify-center rounded-sm bg-surface-sunken active:opacity-70"
              key={shortcut.label}
              onPress={() => applyTime(addMinutes(anchor ?? "09:00", shortcut.minutes))}
            >
              <Text tone="soft" variant="labelS">
                {shortcut.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View className="flex-row gap-2.5 border-t border-line pt-3">
        <Button
          onPress={() => {
            if (onClear) onClear();
            onClose();
          }}
          style={{ flex: 1 }}
          variant="outline"
        >
          {onClear ? "Entfernen" : "Abbrechen"}
        </Button>
        <Button
          onPress={() => {
            onConfirm(`${pad(hours)}:${pad(minutes)}`);
            onClose();
          }}
          style={{ flex: 1 }}
        >
          Fertig
        </Button>
      </View>
    </Dialog>
  );
}

function addMinutes(time: string, amount: number) {
  const { hours, minutes } = parseTime(time, "09:00");
  const total = (((hours * 60 + minutes + amount) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}
