import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useScreenFocused } from "../../hooks/useScreenFocused";
import { useTokens } from "../../theme/useTokens";

/** Tile and gap in px: the full loader for a page or a block, the inline one (18 px) next to a line of text. */
const SIZES = { default: { gap: 4, tile: 26 }, inline: { gap: 2, tile: 8 } } as const;
type LoaderSize = keyof typeof SIZES;
/** One full round of the highlight. Each of the four tiles gets a quarter of it. */
const CYCLE = 1600;
const GROW = 290;
const SHRINK = 380;
const REST_SCALE = 0.74;
const STILL_SCALE = 0.86;
/** Grid positions (top left, top right, bottom left, bottom right) to their turn, so the highlight runs clockwise. */
const TURN_BY_POSITION = [0, 1, 3, 2];
const TURNS = TURN_BY_POSITION.length;

/** Soft ease in and out for the grow and shrink phases (a smoothstep, cheap enough for the UI thread). */
function ease(t: number) {
  "worklet";
  return t * t * (3 - 2 * t);
}

/**
 * How strongly a tile is highlighted (0 to 1) at the shared `progress` of the loader. The tile of turn 0 starts at progress 0,
 * the others start a quarter of a round later each. The value is computed on the UI thread from one shared clock.
 */
function highlight(progress: number, turn: number) {
  "worklet";
  const local = (((progress - turn / TURNS) % 1) + 1) % 1;
  const elapsed = local * CYCLE;
  if (elapsed < GROW) return ease(elapsed / GROW);
  if (elapsed < GROW + SHRINK) return 1 - ease((elapsed - GROW) / SHRINK);
  return 0;
}

/** One tile of the loader: grows to full size while its accent fill fades in, then shrinks back and waits for the next round. */
function LoadingTile({ animated, progress, tile, turn }: { animated: boolean; progress: SharedValue<number>; tile: number; turn: number }) {
  const tokens = useTokens();
  const tileStyle = useAnimatedStyle(() => {
    const level = animated ? highlight(progress.value, turn) : 0;
    return { transform: [{ scale: animated ? REST_SCALE + (1 - REST_SCALE) * level : STILL_SCALE }] };
  });
  const fillStyle = useAnimatedStyle(() => ({ opacity: animated ? highlight(progress.value, turn) : turn === 0 ? 1 : 0 }));

  return (
    <Animated.View style={[{ height: tile, width: tile }, tileStyle]}>
      <View className="flex-1 overflow-hidden rounded-xs bg-accent-soft">
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: tokens.accent }, fillStyle]} />
      </View>
    </Animated.View>
  );
}

/**
 * Loading animation: four rounded tiles in a square, a highlight runs around them clockwise
 * and the active tile grows for a moment. One shared value drives all four tiles on the UI thread, so it keeps running while
 * JavaScript is busy loading. `size="inline"` is the small one that sits next to a line of text. Stands still (first tile highlighted) when "Bewegung reduzieren" is on, and pauses on a hidden screen.
 */
export function LoadingIndicator({ size = "default" }: { size?: LoaderSize }) {
  const { gap, tile } = SIZES[size];
  const side = tile * 2 + gap;
  const reducedMotion = useReducedMotion();
  const focused = useScreenFocused();
  const progress = useSharedValue(0);
  const animated = !reducedMotion;

  useEffect(() => {
    cancelAnimation(progress);
    progress.value = 0;
    if (!animated || !focused) return undefined;
    progress.value = withRepeat(withTiming(1, { duration: CYCLE, easing: Easing.linear }), -1, false);

    return () => cancelAnimation(progress);
  }, [animated, focused, progress]);

  return (
    <View
      accessibilityLabel="Lädt"
      accessibilityRole="progressbar"
      className="flex-row flex-wrap"
      style={{ gap, height: side, width: side }}
    >
      {TURN_BY_POSITION.map((turn) => (
        <LoadingTile animated={animated} key={turn} progress={progress} tile={tile} turn={turn} />
      ))}
    </View>
  );
}
