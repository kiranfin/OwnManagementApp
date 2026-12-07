import { Skeleton as HeroSkeleton } from "heroui-native";
import { View } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";

/** A few placeholder rows (tile, two lines) for list screens while data loads. */
export function SkeletonRows({ count = 4 }: { count?: number }) {
  const reducedMotion = useReducedMotion();
  const variant = reducedMotion ? "none" : "pulse";

  return (
    <View accessibilityLabel="Lädt" accessibilityLiveRegion="polite" className="overflow-hidden rounded-md border border-line bg-surface">
      {Array.from({ length: count }, (_, index) => (
        <View className="flex-row items-center gap-3 px-4 py-3" key={index}>
          <HeroSkeleton className="size-8 rounded-sm" variant={variant} />
          <View className="flex-1 gap-2">
            <HeroSkeleton className="h-3 w-3/4 rounded-full" variant={variant} />
            <HeroSkeleton className="h-2.5 w-1/2 rounded-full" variant={variant} />
          </View>
        </View>
      ))}
    </View>
  );
}
