import Constants from "expo-constants";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { SidebarItem } from "../../../desktop/SidebarItem";
import { getApiUrl, serverChoiceEnabled, useBackendStore } from "../../../store/backend.store";
import { useTokens } from "../../../theme/useTokens";
import { isDesktop } from "../../../web/desktop";
import { BackendSwitcher } from "../../dev/BackendSwitcher";
import { HouseholdSettings } from "../../household/HouseholdSettings";
import { Screen } from "../../layout/Screen";
import { PAGE_MAX_WIDTH } from "../../layout/pageColumn";
import { Bell, Database, Home, Info, Laptop, Palette, UserRound } from "../../ui/icons";
import { ListGroup, ListRow } from "../../ui/ListGroup";
import { Text } from "../../ui/Text";
import { AccountGroup } from "../AccountGroup";
import { AppearanceGroup } from "../AppearanceGroup";
import { NotificationSettings } from "../NotificationSettings";
import { DeviceSettingsGroup } from "./DeviceSettingsGroup";
import { UpdateRow } from "./UpdateRow";

const SECTIONS = [
  { icon: Palette, name: "Darstellung" },
  { icon: Laptop, name: "Windows" },
  { icon: Bell, name: "Benachrichtigungen" },
  { icon: Home, name: "Haushalt" },
  { icon: UserRound, name: "Konto" }
] as const;

export type SettingsSection = (typeof SECTIONS)[number]["name"];

/** The shortcuts of `desktop/shortcuts.ts`, in words. */
const SHORTCUTS = [
  ["Suchen", "Strg K"],
  ["Neues Todo", "Strg N"],
  ["Neue Notiz", "Strg Umschalt N"],
  ["Neu laden", "Strg R oder F5"],
  ["Zurück", "Alt Pfeil links"],
  ["Seitenleiste ein- und ausklappen", "Strg B"],
  ["Heute und die ersten drei Module", "Strg 1 bis 4"],
  ["Einstellungen", "Strg Komma"]
];

type DesktopSettingsProps = {
  initialSection?: SettingsSection;
  navigation: { navigate(route: string): void };
};

function WindowsSection() {
  useBackendStore(); // re-render when the backend target or URL changes

  return (
    <>
      {isDesktop ? <DeviceSettingsGroup group="window" /> : null}
      <ListGroup>
        {isDesktop ? <UpdateRow /> : <ListRow icon={Info} title="Version" value={Constants.expoConfig?.version} />}
        <ListRow
          chevron={serverChoiceEnabled}
          icon={Database}
          onPress={serverChoiceEnabled ? () => useBackendStore.getState().setEditingServer(true) : undefined}
          subtitle={getApiUrl()}
          title="API"
        />
      </ListGroup>
      <View className="gap-2">
        <Text className="px-1" variant="h5">
          Tastenkürzel
        </Text>
        <ListGroup>
          {SHORTCUTS.map(([title, keys]) => (
            <ListRow key={title} title={title} value={keys} />
          ))}
        </ListGroup>
      </View>
      <BackendSwitcher />
    </>
  );
}

/** Settings in the Windows app: the sections on the left, the chosen one beside them. */
export function DesktopSettings({ initialSection = "Darstellung", navigation }: DesktopSettingsProps) {
  const tokens = useTokens();
  const [section, setSection] = useState<SettingsSection>(initialSection);

  return (
    <Screen columnWidth="100%" inset={false} scroll={false}>
      <View className="flex-1 flex-row">
        <View accessibilityLabel="Bereiche" className="w-[232px] gap-0.5 border-r border-line px-2 pt-5">
          <Text accessibilityRole="header" className="px-2.5 pb-2.5" variant="h2">
            Einstellungen
          </Text>
          {SECTIONS.map(({ icon, name }) => (
            <SidebarItem active={name === section} collapsed={false} icon={icon} iconColor={tokens.inkSoft} key={name} label={name} onPress={() => setSection(name)} />
          ))}
        </View>

        <ScrollView className="min-w-0 flex-1" key={section}>
          <View className="gap-4 px-7 py-5" style={{ alignSelf: "center", maxWidth: PAGE_MAX_WIDTH, width: "100%" }}>
            <Text accessibilityRole="header" variant="h2">
              {section}
            </Text>
            {section === "Darstellung" ? <AppearanceGroup /> : null}
            {section === "Windows" ? <WindowsSection /> : null}
            {section === "Benachrichtigungen" && isDesktop ? <DeviceSettingsGroup group="reminders" /> : null}
            {section === "Benachrichtigungen" ? <NotificationSettings onOpen={(route) => navigation.navigate(route)} /> : null}
            {section === "Haushalt" ? <HouseholdSettings hideTitle onEnterCode={() => navigation.navigate("JoinHousehold")} /> : null}
            {section === "Konto" ? <AccountGroup /> : null}
          </View>
        </ScrollView>
      </View>
    </Screen>
  );
}
