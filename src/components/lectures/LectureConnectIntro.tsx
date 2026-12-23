import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { BookOpen } from "../ui/icons";
import { Text } from "../ui/Text";

/** What the module does, above the connect form. */
export function LectureConnectIntro() {
  const tokens = useTokens();

  return (
    <View className="gap-2 rounded-lg bg-tag-teal p-5">
      <BookOpen color={tokens.tagTealText} size={28} />
      <Text className="mt-1 text-tag-teal-text" variant="h3">
        Sieh, was du noch lesen musst
      </Text>
      <Text className="text-tag-teal-text" variant="body">
        Die App holt sich aus KiranfinStudy, welche Vorlesungen es gibt und welche du gelesen hast. Sie ändert dort nichts.
      </Text>
    </View>
  );
}
