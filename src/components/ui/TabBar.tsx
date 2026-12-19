import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useEffect } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToastStore } from "../../store/toast.store";
import { useTokens } from "../../theme/useTokens";
import { LayoutGrid, LucideIcon, SlidersHorizontal, Sun } from "./icons";
import { Text } from "./Text";

const PILL_HEIGHT = 32;
const PILL_WIDTH = 60;

const styles = StyleSheet.create({
  // An explicit radius, because the utility class did not round the pill reliably.
  pill: { borderRadius: PILL_HEIGHT / 2, height: PILL_HEIGHT, overflow: "hidden", width: PILL_WIDTH }
});

const tabIcons: Record<string, LucideIcon> = {
  Heute: Sun,
  Mehr: LayoutGrid,
  Settings: SlidersHorizontal
};

/** Bottom tab bar: surface with a hairline on top, the active tab gets a soft accent pill behind its icon. */
export function TabBar({ descriptors, navigation, state }: BottomTabBarProps) {
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const setTabBarHeight = useToastStore((store) => store.setTabBarHeight);

  // Toasts sit above the tab bar, so the toast store needs to know how tall it is (and that it is gone after sign out).
  useEffect(() => () => setTabBarHeight(0), [setTabBarHeight]);
  const reportHeight = (event: LayoutChangeEvent) => setTabBarHeight(event.nativeEvent.layout.height);

  return (
    <View className="flex-row border-t border-line bg-surface px-2 pt-2" onLayout={reportHeight} style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label = typeof options.tabBarLabel === "string" ? options.tabBarLabel : route.name;
        const Icon = tabIcons[route.name] ?? Sun;

        const onPress = () => {
          const event = navigation.emit({ canPreventDefault: true, target: route.key, type: "tabPress" });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };

        return (
          <Pressable
            accessibilityLabel={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            android_ripple={null}
            className="min-h-14 flex-1 items-center gap-0.5"
            key={route.key}
            onPress={onPress}
          >
            <View
              className={`items-center justify-center ${focused ? "bg-accent-soft" : ""}`}
              style={styles.pill}
            >
              <Icon color={focused ? tokens.accentText : tokens.inkMuted} size={22} strokeWidth={focused ? 2.3 : 2} />
            </View>
            <Text tone={focused ? "ink" : "muted"} variant="caption">
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
