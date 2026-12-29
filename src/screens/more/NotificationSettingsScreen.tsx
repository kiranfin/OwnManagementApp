import { Screen } from "../../components/layout/Screen";
import { NotificationSettings } from "../../components/settings/NotificationSettings";
import { ScreenHeader } from "../../components/ui/ScreenHeader";

export function NotificationSettingsScreen({ navigation }: { navigation: { goBack(): void; navigate(route: "HealthReminders" | "UniSettings"): void } }) {
  return (
    <Screen>
      <ScreenHeader onBack={() => navigation.goBack()} subtitle="Todos, Haushalt, Geburtstage, Watchlist, Health und Uni" title="Benachrichtigungen" />
      <NotificationSettings onOpen={(route) => navigation.navigate(route)} />
    </Screen>
  );
}
