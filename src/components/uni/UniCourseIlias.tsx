import { View } from "react-native";
import { UniCourse } from "../../types";
import { courseObjects } from "../../utils/uniCourses";
import { ExternalLink } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";

type UniCourseIliasProps = { objects: UniCourse["iliasObjects"]; onOpen: (objectKey: string) => void };

/** The ILIAS objects that belong to the course, with how each one was assigned and a way into ILIAS. */
export function UniCourseIlias({ objects, onOpen }: UniCourseIliasProps) {
  const rows = courseObjects(objects);

  return (
    <View className="gap-2">
      <Text className="px-1" tone="muted" variant="labelS">
        Aus ILIAS
      </Text>
      <ListGroup>
        {rows.map((row) => (
          <View className="min-h-14 flex-row items-center gap-3 py-2.5 pl-4 pr-1" key={row.key}>
            <View className="min-w-0 flex-1 gap-0.5">
              <Text numberOfLines={2} variant="labelS">
                {row.label}
              </Text>
              <Text tone="muted" variant="bodyS">
                {row.summary}
              </Text>
            </View>
            {row.objectKey ? <IconButton accessibilityLabel="In ILIAS öffnen" icon={ExternalLink} onPress={() => onOpen(row.objectKey ?? "")} size={18} tone="plain" /> : null}
          </View>
        ))}
      </ListGroup>
    </View>
  );
}
