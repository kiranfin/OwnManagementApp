import { View } from "react-native";
import { PersonRef } from "../../types";
import { personInitials } from "../../utils/people";
import { Text } from "../ui/Text";

/** Small round marker with the initials of a person. The signed in user's own is accent, the other person's plum. */
export function PersonBadge({ mine = false, person }: { mine?: boolean; person: PersonRef }) {
  return (
    <View accessibilityLabel={`Von ${person.displayName}`} accessible className={`size-6 items-center justify-center rounded-full ${mine ? "bg-accent-soft" : "bg-tag-plum"}`}>
      <Text className={mine ? "text-accent-text" : "text-tag-plum-text"} variant="caption">
        {personInitials(person)}
      </Text>
    </View>
  );
}
