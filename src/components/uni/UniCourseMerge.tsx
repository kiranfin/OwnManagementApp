import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { UniCourse } from "../../types";
import { uniTone } from "../../utils/uni";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

type UniCourseMergeProps = {
  course: UniCourse;
  /** The other courses this one may be folded into. */
  others: UniCourse[];
  onMerge: (target: UniCourse) => void;
};

/**
 * "Mit anderem Fach zusammenführen": for a lecture and its exercise that C@MPUS lists as two courses. The user picks the
 * course that stays and confirms, because the merge cannot be undone.
 */
export function UniCourseMerge({ course, others, onMerge }: UniCourseMergeProps) {
  const [picking, setPicking] = useState(false);

  if (others.length === 0) return null;

  const confirm = (target: UniCourse) => {
    setPicking(false);
    showAlert(
      "Fächer zusammenführen?",
      `„${course.title}“ geht in „${target.title}“ auf. Termine, Abgaben und ILIAS Objekte wandern mit, das Fach verschwindet. Das lässt sich nicht rückgängig machen.`,
      [
        { style: "cancel", text: "Abbrechen" },
        { onPress: () => onMerge(target), style: "destructive", text: "Zusammenführen" }
      ]
    );
  };

  return (
    <View className="gap-2">
      <Text className="px-1" tone="muted" variant="labelS">
        Doppelt angelegt?
      </Text>
      <Button block onPress={() => setPicking(true)} variant="outline">
        Mit anderem Fach zusammenführen
      </Button>
      {picking ? (
        <BottomSheet onClose={() => setPicking(false)} title="In welches Fach?">
          <ListGroup>
            {others.map((entry) => (
              <ListRow key={entry.id} onPress={() => confirm(entry)} right={<Tag label={entry.abbreviation} tone={uniTone(entry.color)} />} title={entry.title} />
            ))}
          </ListGroup>
        </BottomSheet>
      ) : null}
    </View>
  );
}
