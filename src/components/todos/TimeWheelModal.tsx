import { useEffect, useRef, useState } from "react";
import { Modal, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { fonts } from "../../theme/fonts";
import { overlay } from "../../theme/tokens";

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

export function Wheel({ formatLabel = pad, onChange, values, value, width }: WheelProps) {
  const colors = useThemeColors();
  const scrollRef = useRef<ScrollView>(null);
  const initialIndex = Math.max(0, values.indexOf(value));
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  const indexFromEvent = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    Math.min(values.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT)));

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = indexFromEvent(event);
    setActiveIndex(index);
    onChange(values[index]);
  };

  return (
    <View style={[styles.wheel, width !== undefined && { width }]}>
      <View pointerEvents="none" style={[styles.band, { backgroundColor: colors.input }]} />
      <ScrollView
        contentContainerStyle={{ paddingVertical: PADDING }}
        decelerationRate="fast"
        nestedScrollEnabled
        onLayout={() => scrollRef.current?.scrollTo({ animated: false, y: initialIndex * ITEM_HEIGHT })}
        onMomentumScrollEnd={settle}
        onScroll={(event) => {
          const index = indexFromEvent(event);
          if (index !== activeIndex) setActiveIndex(index);
        }}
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
              key={item}
              onPress={() => {
                scrollRef.current?.scrollTo({ animated: true, y: index * ITEM_HEIGHT });
                setActiveIndex(index);
                onChange(item);
              }}
              style={styles.item}
            >
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[
                  styles.itemText,
                  {
                    color: distance === 0 ? colors.text : colors.muted,
                    fontFamily: distance === 0 ? fonts.bold : fonts.semibold,
                    opacity: distance === 0 ? 1 : distance === 1 ? 0.7 : 0.35
                  }
                ]}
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
  const colors = useThemeColors();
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
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.root}>
        <Pressable accessibilityLabel="Schließen" onPress={onClose} style={styles.backdrop} />
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

          <View key={wheelKey} style={styles.wheels}>
            <Wheel onChange={setHours} value={hours} values={HOURS} />
            <Text style={[styles.colon, { color: colors.text }]}>:</Text>
            <Wheel onChange={setMinutes} value={minutes} values={MINUTES} />
          </View>

          {shortcuts.length ? (
            <View style={styles.shortcuts}>
              {shortcuts.map((shortcut) => (
                <Pressable
                  key={shortcut.label}
                  onPress={() => applyTime(addMinutes(anchor ?? "09:00", shortcut.minutes))}
                  style={[styles.shortcut, { backgroundColor: colors.input }]}
                >
                  <Text style={[styles.shortcutText, { color: colors.textSoft }]}>{shortcut.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          <View style={[styles.footer, { borderColor: colors.border }]}>
            <Pressable
              onPress={() => {
                if (onClear) onClear();
                onClose();
              }}
              style={[styles.footerButton, { backgroundColor: colors.input }]}
            >
              <Text style={[styles.footerText, { color: colors.muted }]}>{onClear ? "Entfernen" : "Abbrechen"}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onConfirm(`${pad(hours)}:${pad(minutes)}`);
                onClose();
              }}
              style={[styles.footerButton, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.footerText, { color: colors.onAccent }]}>Fertig</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function addMinutes(time: string, amount: number) {
  const { hours, minutes } = parseTime(time, "09:00");
  const total = (((hours * 60 + minutes + amount) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: overlay.scrim
  },
  band: {
    borderRadius: 12,
    height: ITEM_HEIGHT,
    left: 0,
    position: "absolute",
    right: 0,
    top: PADDING
  },
  card: {
    borderRadius: 24,
    elevation: 10,
    gap: 14,
    padding: 16,
    shadowColor: overlay.shadow,
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    width: "84%"
  },
  colon: {
    fontSize: 24,
    fontFamily: fonts.bold,
    marginBottom: 4
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 10,
    paddingTop: 12
  },
  footerButton: {
    alignItems: "center",
    borderRadius: 14,
    flex: 1,
    height: 44,
    justifyContent: "center"
  },
  footerText: {
    fontSize: 14,
    fontFamily: fonts.bold
  },
  item: {
    alignItems: "center",
    height: ITEM_HEIGHT,
    justifyContent: "center"
  },
  itemText: {
    fontSize: 22,
    fontVariant: ["tabular-nums"]
  },
  root: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  },
  shortcut: {
    alignItems: "center",
    borderRadius: 12,
    flex: 1,
    height: 38,
    justifyContent: "center"
  },
  shortcutText: {
    fontSize: 13,
    fontFamily: fonts.bold
  },
  shortcuts: {
    flexDirection: "row",
    gap: 8
  },
  title: {
    fontSize: 17,
    fontFamily: fonts.bold,
    textAlign: "center"
  },
  wheel: {
    height: WHEEL_HEIGHT,
    width: 84
  },
  wheels: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "center"
  }
});
