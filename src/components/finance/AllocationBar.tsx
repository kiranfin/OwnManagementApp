import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { AllocationSlice, allocationLabel } from "../../utils/financeView";

const BAR_HEIGHT = 14;
const SLICE_GAP = 3;
const MIN_SLICE = 6;
/** The three slices fade from the strong teal of the hero to a neutral, the way the mockup steps down. */
const SLICE_OPACITY = [1, 0.55, 0.3];

/** One bar split into the accounts' shares. Each slice has the color of the dot in its row below. */
export function AllocationBar({ slices }: { slices: AllocationSlice[] }) {
  const tokens = useTokens();

  if (slices.length === 0) return null;

  return (
    <View accessibilityLabel={allocationLabel(slices)} accessibilityRole="image" className="flex-row" style={{ gap: SLICE_GAP, height: BAR_HEIGHT }}>
      {slices.map((slice, index) => (
        <View
          className="rounded-xs"
          key={slice.id}
          style={{ backgroundColor: tokens.tagTealText, flex: Math.max(slice.percent, 1), minWidth: MIN_SLICE, opacity: SLICE_OPACITY[Math.min(index, SLICE_OPACITY.length - 1)] }}
        />
      ))}
    </View>
  );
}

/** The dot in front of an account row, same color as its slice. */
export function sliceDotStyle(index: number, color: string) {
  return { backgroundColor: color, opacity: SLICE_OPACITY[Math.min(index, SLICE_OPACITY.length - 1)] };
}
