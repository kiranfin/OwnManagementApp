import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { CalendarDays, Check } from "../ui/icons";

const TOGGLE_DELAY_MS = 260;

type TodoCheckProps = {
  checked: boolean;
  color: string;
  disabled?: boolean;
  onToggle: () => void;
  readOnly?: boolean;
  size?: number;
};

/**
 * Soft rounded-square checkbox: lane-tinted background with a faint check as affordance,
 * filled lane color with white check when done. Shows the new state immediately and
 * fires onToggle after a short delay so the fill is visible before the row moves away.
 */
export function TodoCheck({ checked, color, disabled = false, onToggle, readOnly = false, size = 26 }: TodoCheckProps) {
  const tokens = useTokens();
  const [visualChecked, setVisualChecked] = useState(checked);
  const scale = useRef(new Animated.Value(1)).current;
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resync = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkedRef = useRef(checked);
  checkedRef.current = checked;

  useEffect(() => {
    setVisualChecked(checked);
  }, [checked]);

  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current);
      if (resync.current) clearTimeout(resync.current);
    },
    []
  );

  const handlePress = () => {
    if (pending.current) return;

    setVisualChecked((current) => !current);
    Animated.sequence([
      Animated.timing(scale, { duration: 70, toValue: 0.82, useNativeDriver: true }),
      Animated.spring(scale, { friction: 3, tension: 220, toValue: 1, useNativeDriver: true })
    ]).start();

    pending.current = setTimeout(() => {
      pending.current = null;
      onToggle();
      // If the row is still mounted later (e.g. the request failed and was rolled back), fall back to the real state.
      resync.current = setTimeout(() => setVisualChecked(checkedRef.current), 1500);
    }, TOGGLE_DELAY_MS);
  };

  // Entries from the device calendar cannot be completed here: same box, calendar icon, no press.
  if (readOnly) {
    return (
      <View style={[styles.box, { backgroundColor: `${color}24`, borderRadius: Math.round(size * 0.35), height: size, width: size }]}>
        <CalendarDays color={color} opacity={0.7} size={Math.round(size * 0.5)} strokeWidth={2.4} />
      </View>
    );
  }

  const hitSlop = Math.max(0, Math.ceil((44 - size) / 2));

  return (
    <Pressable
      accessibilityLabel={visualChecked ? "Wieder öffnen" : "Als erledigt markieren"}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: visualChecked, disabled }}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={(event) => {
        event.stopPropagation();
        handlePress();
      }}
    >
      <Animated.View
        style={[
          styles.box,
          {
            backgroundColor: visualChecked ? color : `${color}24`,
            borderRadius: Math.round(size * 0.35),
            height: size,
            opacity: disabled ? 0.5 : 1,
            transform: [{ scale }],
            width: size
          }
        ]}
      >
        <Check color={visualChecked ? tokens.onAccent : color} opacity={visualChecked ? 1 : 0.45} size={Math.round(size * 0.5)} strokeWidth={3} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    justifyContent: "center"
  }
});
