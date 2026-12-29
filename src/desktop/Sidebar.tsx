import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Module, moduleGroups, modules } from "../components/more/modules";
import { Avatar } from "../components/ui/Avatar";
import { ExternalLink, EyeOff, LayoutGrid, Settings, Sun } from "../components/ui/icons";
import { IconButton } from "../components/ui/IconButton";
import { toneInk } from "../components/ui/tagInk";
import { Text } from "../components/ui/Text";
import { useAuthStore } from "../store/auth.store";
import { useModuleLayoutStore } from "../store/moduleLayout.store";
import { useTokens } from "../theme/useTokens";
import { useContextMenuStore } from "./contextMenu.store";
import { HOME_ROUTE, MODULES_ROUTE, SETTINGS_ROUTE } from "./routes";
import { SidebarItem } from "./SidebarItem";
import { useSidebarCounts } from "./useSidebarCounts";

const SIDEBAR_WIDTH = 248;
const COLLAPSED_WIDTH = 56;

type SidebarProps = {
  /** Start screen of the entry the screen on show belongs to. */
  active: string;
  collapsed: boolean;
  onOpen: (route: string) => void;
};

/** Settings and name of the signed in user at the foot of the sidebar. */
function UserRow({ active, collapsed, onOpen }: SidebarProps) {
  const user = useAuthStore((state) => state.user);
  if (!user) return null;

  const name = user.displayName?.trim() || user.email;
  const open = () => onOpen(SETTINGS_ROUTE);

  return (
    <View className={`flex-row items-center gap-1 border-t border-line pt-2 ${collapsed ? "justify-center" : ""}`}>
      {collapsed ? null : (
        <Pressable accessibilityLabel={`${name}, Einstellungen öffnen`} accessibilityRole="link" className="h-9 min-w-0 flex-1 flex-row items-center gap-2.5 rounded-xs px-2" onPress={open}>
          <Avatar person={{ avatarUrl: user.avatarUrl, displayName: name, id: user.id }} size={24} />
          <Text className="shrink" numberOfLines={1} variant="labelS">
            {name}
          </Text>
        </Pressable>
      )}
      <IconButton accessibilityLabel="Einstellungen" active={active === SETTINGS_ROUTE} icon={Settings} onPress={open} size={18} tone="plain" />
    </View>
  );
}

/**
 * The navigation of the Windows app: Heute, the modules in their four groups and the signed in user. Modules hidden on this
 * PC are left out. A right click on a module hides it or leads to the page where modules are shown again.
 */
export function Sidebar({ active, collapsed, onOpen }: SidebarProps) {
  const tokens = useTokens();
  const counts = useSidebarCounts();
  const hidden = useModuleLayoutStore((state) => state.hidden);
  const toggleHidden = useModuleLayoutStore((state) => state.toggleHidden);
  const [closed, setClosed] = useState<string[]>([]);

  const openMenu = (module: Module & { route: string }, x: number, y: number) =>
    useContextMenuStore.getState().open({
      items: [
        { icon: ExternalLink, label: "Öffnen", onSelect: () => onOpen(module.route) },
        { icon: EyeOff, label: "Ausblenden", onSelect: () => toggleHidden(module.id) },
        { icon: LayoutGrid, label: "Module anzeigen und ordnen", onSelect: () => onOpen(MODULES_ROUTE) }
      ],
      x,
      y
    });

  const item = (id: string) => {
    const module = modules.find((entry) => entry.id === id);
    if (!module?.route || hidden.includes(id)) return null;
    const { route } = module;

    return (
      <SidebarItem
        active={active === route}
        collapsed={collapsed}
        count={counts[id]}
        icon={module.icon}
        iconColor={toneInk(tokens, module.tone)}
        key={id}
        label={module.label}
        onContextMenu={(x, y) => openMenu({ ...module, route }, x, y)}
        onPress={() => onOpen(route)}
      />
    );
  };

  const toggleGroup = (name: string) => setClosed((current) => (current.includes(name) ? current.filter((entry) => entry !== name) : [...current, name]));

  return (
    <View accessibilityLabel="Module" className="px-2 pb-2" role="navigation" style={{ width: collapsed ? COLLAPSED_WIDTH : SIDEBAR_WIDTH }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <SidebarItem active={active === HOME_ROUTE} collapsed={collapsed} icon={Sun} iconColor={tokens.inkSoft} label="Heute" onPress={() => onOpen(HOME_ROUTE)} />
        {moduleGroups.map((group) => (
          <View className="mt-2" key={group.name}>
            {collapsed ? null : (
              <Pressable accessibilityRole="button" aria-expanded={!closed.includes(group.name)} className="h-7 justify-center rounded-xs px-2.5" onPress={() => toggleGroup(group.name)}>
                <Text tone="muted" variant="caption">
                  {group.name}
                </Text>
              </Pressable>
            )}
            {closed.includes(group.name) && !collapsed ? null : group.ids.map(item)}
          </View>
        ))}
      </ScrollView>
      <UserRow active={active} collapsed={collapsed} onOpen={onOpen} />
    </View>
  );
}
