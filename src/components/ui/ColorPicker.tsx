import { useCallback, useMemo, useRef, useState } from "react";
import { AccessibilityActionEvent, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { hslToHex, hsvToHex, type Hsv } from "../../theme/color";
import { arcPath, hueAt, pickerLayout, polar, squareAt, zoneAt, type PickerZone } from "./colorPickerGeometry";

type ColorPickerProps = {
  accessibilityLabel: string;
  /** Called once when the finger lifts (or a screen reader steps a value), not on every move. */
  onChange: (color: Hsv) => void;
  size?: number;
  value: Hsv;
};

const DEFAULT_SIZE = 280;
/** Ring thickness doubles as the touch target, so it stays at 44. */
const RING_THICKNESS = 44;
const SEGMENT_DEGREES = 4;
/** Segments overlap a little so no hairline gaps show between them. */
const SEGMENT_OVERLAP = 0.8;
const SQUARE_RADIUS = 12;
const THUMB_SIZE = 36;
const THUMB_INNER = 24;
const HUE_STEP = 15;
const LEVEL_STEP = 0.1;

/** The palette itself: a pure hue, white at the left edge of the square and black at its bottom edge. These are not theme colors. */
const WHITE = "#FFFFFF";
const BLACK = "#000000";

const clamp = (level: number) => Math.min(1, Math.max(0, level));

const levelActions = [
  { name: "saturationUp", label: "Mehr Sättigung" },
  { name: "saturationDown", label: "Weniger Sättigung" },
  { name: "valueUp", label: "Heller" },
  { name: "valueDown", label: "Dunkler" }
];

/**
 * Color picker: a hue ring with a saturation and brightness square inside, so every color can be chosen.
 * The thumbs follow the finger and the choice is reported when it lifts. Screen readers step each value with actions.
 */
export function ColorPicker({ accessibilityLabel, onChange, size = DEFAULT_SIZE, value }: ColorPickerProps) {
  const [draft, setDraft] = useState<Hsv | null>(null);
  const draftRef = useRef<Hsv | null>(null);
  const zoneRef = useRef<PickerZone | null>(null);
  const layout = useMemo(() => pickerLayout(size, RING_THICKNESS), [size]);
  const shown = draft ?? value;
  const pureHue = hslToHex(shown.hue, 1, 0.5);

  const segments = useMemo(() => {
    const count = 360 / SEGMENT_DEGREES;
    return Array.from({ length: count }, (_, index) => {
      const from = index * SEGMENT_DEGREES;
      return {
        color: hslToHex(from + SEGMENT_DEGREES / 2, 1, 0.5),
        d: arcPath(layout.center, layout.ringRadius, from, from + SEGMENT_DEGREES + SEGMENT_OVERLAP),
        key: from
      };
    });
  }, [layout]);

  const pick = useCallback(
    (x: number, y: number) => {
      const base = draftRef.current ?? value;
      if (zoneRef.current === "ring") draftRef.current = { ...base, hue: hueAt(layout, x, y) };
      else if (zoneRef.current === "square") draftRef.current = { ...base, ...squareAt(layout, x, y) };
      else return;
      setDraft(draftRef.current);
    },
    [layout, value]
  );

  const begin = useCallback(
    (x: number, y: number) => {
      zoneRef.current = zoneAt(layout, x, y);
      pick(x, y);
    },
    [layout, pick]
  );

  const commit = useCallback(() => {
    const picked = draftRef.current;
    draftRef.current = null;
    zoneRef.current = null;
    setDraft(null);
    if (picked) onChange(picked);
  }, [onChange]);

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onBegin((event) => begin(event.x, event.y))
        .onUpdate((event) => pick(event.x, event.y))
        .onFinalize(commit),
    [begin, commit, pick]
  );

  const stepHue = (event: AccessibilityActionEvent) => {
    const direction = event.nativeEvent.actionName === "increment" ? 1 : -1;
    onChange({ ...value, hue: (value.hue + direction * HUE_STEP + 360) % 360 });
  };

  const stepLevel = (event: AccessibilityActionEvent) => {
    const name = event.nativeEvent.actionName;
    const step = name.endsWith("Up") ? LEVEL_STEP : -LEVEL_STEP;
    onChange(name.startsWith("saturation") ? { ...value, saturation: clamp(value.saturation + step) } : { ...value, value: clamp(value.value + step) });
  };

  const hueThumb = polar(layout.center, layout.ringRadius, shown.hue);
  const squareThumb = { x: layout.squareLeft + shown.saturation * layout.squareSide, y: layout.squareTop + (1 - shown.value) * layout.squareSide };

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ height: size, width: size }}>
        <Svg height={size} width={size}>
          <Defs>
            <LinearGradient id="picker-saturation" x1="0" x2="1" y1="0" y2="0">
              <Stop offset="0" stopColor={WHITE} />
              <Stop offset="1" stopColor={pureHue} />
            </LinearGradient>
            <LinearGradient id="picker-value" x1="0" x2="0" y1="0" y2="1">
              <Stop offset="0" stopColor={BLACK} stopOpacity="0" />
              <Stop offset="1" stopColor={BLACK} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          {segments.map((segment) => (
            <Path d={segment.d} fill="none" key={segment.key} stroke={segment.color} strokeWidth={RING_THICKNESS} />
          ))}
          <Rect fill="url(#picker-saturation)" height={layout.squareSide} rx={SQUARE_RADIUS} width={layout.squareSide} x={layout.squareLeft} y={layout.squareTop} />
          <Rect fill="url(#picker-value)" height={layout.squareSide} rx={SQUARE_RADIUS} width={layout.squareSide} x={layout.squareLeft} y={layout.squareTop} />
        </Svg>
        <Thumb color={pureHue} x={hueThumb.x} y={hueThumb.y} />
        <Thumb color={hsvToHex(shown)} x={squareThumb.x} y={squareThumb.y} />

        <View
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          accessibilityLabel={`${accessibilityLabel}, Farbton`}
          accessibilityRole="adjustable"
          accessibilityValue={{ text: `${Math.round(shown.hue)} Grad` }}
          accessible
          onAccessibilityAction={stepHue}
          pointerEvents="none"
          style={{ height: size, position: "absolute", width: size }}
        />
        <View
          accessibilityActions={levelActions}
          accessibilityLabel={`${accessibilityLabel}, Sättigung und Helligkeit`}
          accessibilityRole="adjustable"
          accessibilityValue={{ text: `Sättigung ${Math.round(shown.saturation * 100)} Prozent, Helligkeit ${Math.round(shown.value * 100)} Prozent` }}
          accessible
          onAccessibilityAction={stepLevel}
          pointerEvents="none"
          style={{ height: layout.squareSide, left: layout.squareLeft, position: "absolute", top: layout.squareTop, width: layout.squareSide }}
        />
      </View>
    </GestureDetector>
  );
}

/** Round handle with an ink ring, centered on a point. */
function Thumb({ color, x, y }: { color: string; x: number; y: number }) {
  return (
    <View
      className="absolute items-center justify-center rounded-full border-2 border-ink bg-surface"
      pointerEvents="none"
      style={{ height: THUMB_SIZE, left: x - THUMB_SIZE / 2, top: y - THUMB_SIZE / 2, width: THUMB_SIZE }}
    >
      <View className="rounded-full" style={{ backgroundColor: color, height: THUMB_INNER, width: THUMB_INNER }} />
    </View>
  );
}
