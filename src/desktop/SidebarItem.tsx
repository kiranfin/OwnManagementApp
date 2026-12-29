import { Pressable, View } from "react-native";
import { LucideIcon } from "../components/ui/icons";
import { Text } from "../components/ui/Text";

type SidebarItemProps = {
  active: boolean;
  collapsed: boolean;
  count?: number;
  icon: LucideIcon;
  iconColor: string;
  label: string;
  onPress: () => void;
  onContextMenu?: (x: number, y: number) => void;
};

/** One entry of the sidebar. Collapsed it is only the icon, its name then shows as a tooltip. */
export function SidebarItem({ active, collapsed, count, icon: Icon, iconColor, label, onContextMenu, onPress }: SidebarItemProps) {
  return (
    <div
      onContextMenu={
        onContextMenu
          ? (event) => {
              event.preventDefault();
              onContextMenu(event.clientX, event.clientY);
            }
          : undefined
      }
      style={{ display: "flex", flexDirection: "column" }}
      title={collapsed ? label : undefined}
    >
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="link"
        accessibilityState={{ selected: active }}
        aria-current={active ? "page" : undefined}
        className={`h-8 flex-row items-center gap-2.5 rounded-xs ${collapsed ? "justify-center" : "px-2.5"} ${active ? "bg-surface-sunken" : ""}`}
        onPress={onPress}
      >
        <Icon color={iconColor} size={18} />
        {collapsed ? null : (
          <>
            <View className="min-w-0 flex-1">
              <Text className={active ? "font-semibold" : "font-medium"} numberOfLines={1} tone={active ? "ink" : "soft"} variant="bodyS">
                {label}
              </Text>
            </View>
            {count ? (
              <Text tabular tone="muted" variant="caption">
                {count}
              </Text>
            ) : null}
          </>
        )}
      </Pressable>
    </div>
  );
}
