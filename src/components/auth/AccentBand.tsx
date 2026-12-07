import { View } from "react-native";
import { accentPresets } from "../../theme/palette";
import { accentTokensOf } from "../../theme/accent";
import { useThemeStore } from "../../store/theme.store";

/** Colored tabs at the top of the login screens, like the index tabs of a notebook. The first is the current accent. */
export function AccentBand() {
  const mode = useThemeStore((state) => state.mode);
  const accent = useThemeStore((state) => state.accent);
  const tabs = [
    { color: accentTokensOf(accent, mode).accent, flex: 6, height: 72 },
    { color: accentPresets.salbei[mode].accent, flex: 3, height: 60 },
    { color: accentPresets.mohn[mode].accent, flex: 1.5, height: 72 },
    { color: accentPresets.senf[mode].accent, flex: 1, height: 52 }
  ];

  return (
    <View accessibilityElementsHidden className="-mx-4 -mt-4 flex-row gap-2 px-6" importantForAccessibility="no-hide-descendants">
      {tabs.map((tab) => (
        <View className="rounded-b-[14px]" key={tab.color} style={{ backgroundColor: tab.color, flex: tab.flex, height: tab.height }} />
      ))}
    </View>
  );
}
