import { View } from "react-native";
import { GraduationCap } from "../ui/icons";
import { Text } from "../ui/Text";
import { useTokens } from "../../theme/useTokens";

/** The green block that opens the setup: what the two calendar links are for. */
export function UniSetupIntro() {
  const tokens = useTokens();

  return (
    <View className="gap-1.5 rounded-lg bg-tag-green p-5">
      <GraduationCap color={tokens.tagGreenText} size={28} />
      <Text className="text-tag-green-text" variant="h6">
        Dein Semester kommt von selbst
      </Text>
      <Text className="text-tag-green-text" variant="bodyS">
        Zwei Kalender Links reichen: Stundenplan und Prüfungen aus C@MPUS, Abgaben aus ILIAS.
      </Text>
    </View>
  );
}
