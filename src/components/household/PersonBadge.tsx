import { View } from "react-native";
import { PersonRef } from "../../types";
import { personInitials } from "../../utils/people";
import { Text } from "../ui/Text";

/** Small round marker with the initials of the other person, on shared items. */
export function PersonBadge({ person }: { person: PersonRef }) {
  return (
    <View accessibilityLabel={`Von ${person.displayName}`} accessible className="size-6 items-center justify-center rounded-full bg-tag-plum">
      <Text className="text-tag-plum-text" variant="caption">
        {personInitials(person)}
      </Text>
    </View>
  );
}
