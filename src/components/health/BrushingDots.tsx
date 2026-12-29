import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { Check } from "../ui/icons";

const SIZES = { lg: { box: "size-11", check: 22, gap: "gap-2" }, md: { box: "size-4", check: 0, gap: "gap-1.5" }, sm: { box: "size-3.5", check: 0, gap: "gap-1.5" } };

/** One circle per brushing the day wants: filled when done, dashed while open. Only decoration, the text beside it says the same. */
export function BrushingDots({ done, size, total }: { done: number; size: keyof typeof SIZES; total: number }) {
  const tokens = useTokens();
  const { box, check, gap } = SIZES[size];

  return (
    <View accessibilityElementsHidden className={`flex-row ${gap}`} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: total }, (_, index) => (
        <View className={`${box} items-center justify-center rounded-full ${index < done ? "bg-tag-teal-text" : "border-2 border-dashed border-tag-teal-text"}`} key={index}>
          {index < done && check > 0 ? <Check color={tokens.tagTeal} size={check} /> : null}
        </View>
      ))}
    </View>
  );
}
