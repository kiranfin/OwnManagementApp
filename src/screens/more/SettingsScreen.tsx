import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { Muted, Title } from "../../components/ui/Typography";
import { API_URL } from "../../api/client";
import { useAuthStore } from "../../store/auth.store";

export function SettingsScreen() {
  const logout = useAuthStore((state) => state.logout);

  return (
    <Screen>
      <Title>Settings</Title>
      <Card>
        <Muted>API: {API_URL}</Muted>
      </Card>
      <PrimaryButton variant="danger" onPress={logout}>
        Ausloggen
      </PrimaryButton>
    </Screen>
  );
}
