import { StyleSheet, Text } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { Card } from "../../components/ui/Card";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { Muted, Title } from "../../components/ui/Typography";
import { useAuthStore } from "../../store/auth.store";
import { colors } from "../../theme/colors";

export function MoreScreen({ navigation }: { navigation: any }) {
  const user = useAuthStore((state) => state.user);

  return (
    <Screen>
      <Title>Mehr</Title>
      <Card>
        <Text style={styles.name}>{user?.displayName ?? user?.email}</Text>
        <Muted>{user?.email}</Muted>
      </Card>
      <PrimaryButton onPress={() => navigation.navigate("NotesList")}>Notes</PrimaryButton>
      <PrimaryButton variant="secondary" onPress={() => navigation.navigate("Settings")}>Settings</PrimaryButton>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800"
  }
});
