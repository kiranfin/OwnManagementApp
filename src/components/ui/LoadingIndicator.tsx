import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const TILE = 26;
const GAP = 4;
const SIZE = TILE * 2 + GAP;
/** One full round of the highlight. Each of the four tiles gets a quarter of it. */
const CYCLE = 1600;
const GROW = 290;
const SHRINK = 380;
const REST_SCALE = 0.74;
const STILL_SCALE = 0.86;
/** Grid positions (top left, top right, bottom left, bottom right) to their turn, so the highlight runs clockwise. */
const TURN_BY_POSITION = [0, 1, 3, 2];

const standard = Easing.bezier(0.4, 0, 0.2, 1);

/**
 * One tile of the loader: grows to full size while its accent fill fades in, then shrinks back
 * and waits for the next round. `turn` staggers the start so the tiles take turns.
 */
function LoadingTile({ animated, turn }: { animated: boolean; turn: number }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0);
    if (!animated) return;

    const offset = (CYCLE / 4) * turn;
    const animation = Animated.sequence([
      Animated.delay(offset),
      Animated.loop(
        Animated.sequence([
          Animated.timing(progress, { duration: GROW, easing: standard, toValue: 1, useNativeDriver: true }),
          Animated.timing(progress, { duration: SHRINK, easing: standard, toValue: 0, useNativeDriver: true }),
          Animated.delay(CYCLE - GROW - SHRINK)
        ])
      )
    ]);
    animation.start();

    return () => animation.stop();
  }, [animated, progress, turn]);

  const scale = animated ? progress.interpolate({ inputRange: [0, 1], outputRange: [REST_SCALE, 1] }) : STILL_SCALE;
  const fillOpacity = animated ? progress : turn === 0 ? 1 : 0;

  return (
    <Animated.View
      className="overflow-hidden rounded-xs bg-accent-soft"
      style={{ height: TILE, transform: [{ scale }], width: TILE }}
    >
      <Animated.View className="absolute inset-0 bg-accent" style={{ opacity: fillOpacity }} />
    </Animated.View>
  );
}

/**
 * Loading animation: four rounded tiles in a square, a highlight runs around them clockwise
 * and the active tile grows for a moment. Stands still (first tile highlighted) when
 * "Bewegung reduzieren" is on.
 */
export function LoadingIndicator() {
  const reducedMotion = useReducedMotion();

  return (
    <View
      accessibilityLabel="Lädt"
      accessibilityRole="progressbar"
      className="flex-row flex-wrap"
      style={{ gap: GAP, height: SIZE, width: SIZE }}
    >
      {TURN_BY_POSITION.map((turn) => (
        <LoadingTile animated={!reducedMotion} key={turn} turn={turn} />
      ))}
    </View>
  );
}
